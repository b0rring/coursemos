import datetime
import json
import os
import re
import secrets
import time

from fastapi import APIRouter, BackgroundTasks, File, Header, HTTPException, UploadFile
from pydantic import BaseModel

import hub
import store
from services import llm
from services.safety import check_safety

router = APIRouter()
UPLOADS = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOADS, exist_ok=True)

# ---------- 로그인 ----------


def user_from(token: str | None) -> dict | None:
    if not token:
        return None
    row = store.one("SELECT u.* FROM tokens t JOIN users u ON u.id=t.user_id WHERE t.token=?", (token.removeprefix("Bearer "),))
    return row


def need(authorization: str | None) -> dict:
    u = user_from(authorization)
    if not u:
        raise HTTPException(401, "로그인이 필요해요")
    return u


def pub(u: dict) -> dict:
    return {"id": str(u["id"]), "email": u["email"], "name": u["name"], "bio": u.get("bio") or "", "avatar": u.get("avatar") or ""}


class SignupIn(BaseModel):
    name: str
    email: str
    pw: str


class LoginIn(BaseModel):
    email: str
    pw: str


@router.post("/auth/signup")
def signup(b: SignupIn):
    email, name = b.email.strip().lower(), b.name.strip()[:30]
    if not name or not re.match(r"^\S+@\S+\.\S+$", email) or len(b.pw) < 4:
        raise HTTPException(422, "이름, 이메일, 비밀번호(4자 이상)를 확인해 주세요")
    if store.one("SELECT id FROM users WHERE email=?", (email,)):
        raise HTTPException(409, "이미 가입된 이메일이에요")
    uid = store.create_user(email, name, b.pw)
    return {"token": store.new_token(uid), "user": pub(store.one("SELECT * FROM users WHERE id=?", (uid,)))}


@router.post("/auth/login")
def login(b: LoginIn):
    u = store.one("SELECT * FROM users WHERE email=?", (b.email.strip().lower(),))
    if not u or store.hash_pw(b.pw, u["salt"]) != u["hash"]:
        raise HTTPException(401, "이메일이나 비밀번호가 맞지 않아요")
    return {"token": store.new_token(u["id"]), "user": pub(u)}


@router.get("/me")
def me(authorization: str | None = Header(None)):
    return {"user": pub(need(authorization))}


class ProfileIn(BaseModel):
    bio: str = ""
    avatar: str = ""


@router.post("/me/profile")
def edit_profile(b: ProfileIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if b.avatar and not b.avatar.startswith("/files/"):
        raise HTTPException(422, "프로필 사진을 다시 골라 주세요")
    store.run("UPDATE users SET bio=?, avatar=? WHERE id=?", (b.bio.strip()[:200], b.avatar, u["id"]))
    changed()
    return {"user": pub(store.one("SELECT * FROM users WHERE id=?", (u["id"],)))}


# ---------- 전체 동기화 (화면이 쓰는 모든 목록을 한 번에) ----------


def tour_json(t: dict) -> dict:
    return {
        "id": str(t["id"]), "title": t["title"], "region": t["region"], "price": t["price"], "days": t["days"], "capacity": t["capacity"],
        "plan": t["plan"], "host": t["host"], "hostId": str(t["owner_id"]), "business": bool(t["business"]), "popularity": t["popularity"],
        "hue": t["hue"], "photos": json.loads(t["photos"]), "stops": json.loads(t["stops"]), "weekdays": json.loads(t["weekdays"]),
        "date": t["tdate"] or "", "time": t["ttime"] or "",
    }


@router.get("/sync")
def sync(authorization: str | None = Header(None)):
    me_ = user_from(authorization)
    tours = [tour_json(t) for t in store.q("SELECT t.*, u.name AS host FROM tours t JOIN users u ON u.id=t.owner_id ORDER BY t.id DESC")]
    reviews = [
        {"id": str(r["id"]), "tourId": str(r["tour_id"]), "userId": str(r["user_id"]), "author": r["author"], "rating": r["rating"], "text": r["text"], "at": r["created"] * 1000}
        for r in store.q("SELECT r.*, u.name AS author FROM reviews r JOIN users u ON u.id=r.user_id ORDER BY r.id DESC")
    ]
    likes: dict[int, list[str]] = {}
    for l in store.q("SELECT * FROM likes"):
        likes.setdefault(l["post_id"], []).append(str(l["user_id"]))
    comments: dict[int, list[dict]] = {}
    for c in store.q("SELECT c.*, u.name AS author FROM comments c JOIN users u ON u.id=c.user_id ORDER BY c.id"):
        comments.setdefault(c["post_id"], []).append({"id": str(c["id"]), "author": c["author"], "text": c["text"], "at": c["created"] * 1000})
    posts = [
        {"id": str(p["id"]), "title": p["title"], "kind": p["kind"], "body": p["body"], "photos": json.loads(p["photos"]), "hue": p["hue"],
         "region": p["region"] or "", "tags": json.loads(p["tags"] or "[]"),
         "author": p["author"], "authorId": str(p["owner_id"]), "at": p["created"] * 1000, "likedBy": likes.get(p["id"], []), "comments": comments.get(p["id"], [])}
        for p in store.q("SELECT p.*, u.name AS author FROM posts p JOIN users u ON u.id=p.owner_id ORDER BY p.id DESC")
    ]
    apps: list[dict] = []
    if me_:
        for a in store.q(
            "SELECT a.*, u.name AS name, t.owner_id AS owner FROM apps a JOIN users u ON u.id=a.user_id JOIN tours t ON t.id=a.tour_id "
            "WHERE a.user_id=? OR t.owner_id=? ORDER BY a.id DESC", (me_["id"], me_["id"])):
            apps.append({"id": str(a["id"]), "tourId": str(a["tour_id"]), "people": a["people"], "at": a["created"] * 1000, "status": a["status"], "userId": str(a["user_id"]), "name": a["name"], "amount": a["amount"] or 0, "method": a["method"] or ""})
    # 다른 사람에게 보여도 되는 정보만 (이메일은 빼고), 진행한 투어 수는 확정된 신청으로 센다
    done = {r["owner_id"]: r["n"] for r in store.q("SELECT t.owner_id, COUNT(*) AS n FROM apps a JOIN tours t ON t.id=a.tour_id WHERE a.status='확정' GROUP BY t.owner_id")}
    users = [{"id": str(u["id"]), "name": u["name"], "bio": u["bio"] or "", "avatar": u["avatar"] or "", "done": done.get(u["id"], 0)} for u in store.q("SELECT id, name, bio, avatar FROM users")]
    records = [{"id": str(r["id"]), "userId": str(r["user_id"]), "sido": r["sido"], "sigungu": r["sigungu"], "photo": r["photo"], "at": r["created"] * 1000}
               for r in store.q("SELECT * FROM records ORDER BY id DESC")]
    return {"tours": tours, "reviews": reviews, "posts": posts, "apps": apps, "users": users, "records": records}


def changed() -> None:
    hub.push(None, {"t": "changed"})


def notify(user_id: int, text: str, link: str = "") -> None:
    nid = store.run("INSERT INTO notifications(user_id,text,link,created) VALUES(?,?,?,?)", (user_id, text, link, time.time()))
    hub.push([user_id], {"t": "notify", "n": {"id": str(nid), "text": text, "link": link, "at": time.time() * 1000, "read": False}})


# ---------- 투어 ----------


class TourIn(BaseModel):
    title: str
    region: str
    price: int
    days: str = "당일"
    capacity: int = 4
    plan: str
    business: bool = False
    photos: list[str] = []
    stops: list[dict] = []
    date: str  # 2026-12-05
    time: str  # 10:00


@router.post("/tours")
def add_tour(b: TourIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if not b.title.strip() or not b.region.strip() or not b.plan.strip() or b.price < 0 or b.capacity < 1:
        raise HTTPException(422, "투어 내용을 확인해 주세요")
    if not b.photos:
        raise HTTPException(422, "사진을 한 장 이상 올려 주세요")
    try:
        day = datetime.date.fromisoformat(b.date)
        datetime.time.fromisoformat(b.time)
    except ValueError:
        raise HTTPException(422, "날짜와 시간을 확인해 주세요")
    weekday = (day.weekday() + 1) % 7  # 파이썬은 월요일이 0, 앱은 일요일이 0
    tid = store.run(
        "INSERT INTO tours(owner_id,title,region,price,days,capacity,plan,business,popularity,hue,photos,stops,weekdays,tdate,ttime,created) VALUES(?,?,?,?,?,?,?,?,0,?,?,?,?,?,?,?)",
        (u["id"], b.title.strip()[:80], b.region.strip()[:20], b.price, b.days[:20], b.capacity, b.plan.strip()[:3000], int(b.business), secrets.randbelow(360),
         json.dumps(b.photos[:10]), json.dumps(b.stops[:30], ensure_ascii=False), json.dumps([weekday]), b.date, b.time[:5], time.time()),
    )
    changed()
    return {"id": str(tid)}


@router.put("/tours/{tid}")
def edit_tour(tid: int, b: TourIn, authorization: str | None = Header(None)):
    u = need(authorization)
    t = store.one("SELECT owner_id FROM tours WHERE id=?", (tid,))
    if not t or t["owner_id"] != u["id"]:
        raise HTTPException(403, "내 투어만 고칠 수 있어요")
    if not b.title.strip() or not b.region.strip() or not b.plan.strip() or b.price < 0 or b.capacity < 1 or not b.photos:
        raise HTTPException(422, "투어 내용과 사진을 확인해 주세요")
    try:
        day = datetime.date.fromisoformat(b.date)
        datetime.time.fromisoformat(b.time)
    except ValueError:
        raise HTTPException(422, "날짜와 시간을 확인해 주세요")
    store.run(
        "UPDATE tours SET title=?,region=?,price=?,days=?,capacity=?,plan=?,business=?,photos=?,stops=?,weekdays=?,tdate=?,ttime=? WHERE id=?",
        (b.title.strip()[:80], b.region.strip()[:20], b.price, b.days[:20], b.capacity, b.plan.strip()[:3000], int(b.business), json.dumps(b.photos[:10]),
         json.dumps(b.stops[:30], ensure_ascii=False), json.dumps([(day.weekday() + 1) % 7]), b.date, b.time[:5], tid),
    )
    changed()
    return {"id": str(tid)}


@router.delete("/tours/{tid}")
def del_tour(tid: int, authorization: str | None = Header(None)):
    u = need(authorization)
    t = store.one("SELECT owner_id FROM tours WHERE id=?", (tid,))
    if not t or t["owner_id"] != u["id"]:
        raise HTTPException(403, "내 투어만 지울 수 있어요")
    if store.one("SELECT id FROM apps WHERE tour_id=? AND status='확정'", (tid,)):
        raise HTTPException(409, "확정된 신청이 있어서 지울 수 없어요")
    store.run("DELETE FROM apps WHERE tour_id=?", (tid,))
    store.run("DELETE FROM reviews WHERE tour_id=?", (tid,))
    store.run("DELETE FROM tours WHERE id=?", (tid,))
    changed()
    return {"ok": True}


class ApplyIn(BaseModel):
    people: int = 1
    method: str = "카드"  # 가짜 결제 수단. 실제로 돈이 오가지 않는다


@router.post("/tours/{tid}/apply")
def apply(tid: int, b: ApplyIn, authorization: str | None = Header(None)):
    u = need(authorization)
    t = store.one("SELECT * FROM tours WHERE id=?", (tid,))
    if not t:
        raise HTTPException(404, "투어를 찾을 수 없어요")
    if t["owner_id"] == u["id"]:
        raise HTTPException(422, "내 투어에는 신청할 수 없어요")
    if not 1 <= b.people <= t["capacity"]:
        raise HTTPException(422, f"인원은 1명에서 {t['capacity']}명 사이로 골라 주세요")
    if store.one("SELECT id FROM apps WHERE tour_id=? AND user_id=?", (tid, u["id"])):
        raise HTTPException(409, "이미 신청했어요")
    if t["tdate"] and t["tdate"] < datetime.date.today().isoformat():
        raise HTTPException(422, "이미 지난 투어예요")
    amount = t["price"]  # 금액은 투어 1회 기준이라 인원수를 곱하지 않는다
    # 가짜 결제: 결제가 끝났다고 치고 신청을 만든다. 진행자가 확정하면 신청이 완료된다.
    store.run("INSERT INTO apps(tour_id,user_id,people,status,created,amount,method) VALUES(?,?,?,?,?,?,?)", (tid, u["id"], b.people, "대기", time.time(), amount, b.method[:10]))
    notify(t["owner_id"], f"{u['name']}님이 '{t['title']}'에 {b.people}명, {amount:,}원을 결제하고 신청했어요. 확정해 주세요", f"/profile")
    changed()
    return {"ok": True}


@router.post("/apps/{aid}/confirm")
def confirm(aid: int, authorization: str | None = Header(None)):
    u = need(authorization)
    a = store.one("SELECT a.*, t.owner_id, t.title FROM apps a JOIN tours t ON t.id=a.tour_id WHERE a.id=?", (aid,))
    if not a or a["owner_id"] != u["id"]:
        raise HTTPException(403, "내 투어의 신청만 확정할 수 있어요")
    if a["status"] != "확정":
        store.run("UPDATE apps SET status='확정' WHERE id=?", (aid,))
        store.run("UPDATE tours SET popularity=popularity+1 WHERE id=?", (a["tour_id"],))  # 인기도는 확정된 신청에서만 오른다
        notify(a["user_id"], f"'{a['title']}' 신청이 확정됐어요", f"/tour/{a['tour_id']}")
        changed()
    return {"ok": True}


class ReviewIn(BaseModel):
    rating: int
    text: str


@router.post("/tours/{tid}/reviews")
def review(tid: int, b: ReviewIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if not 1 <= b.rating <= 5 or not b.text.strip():
        raise HTTPException(422, "별점과 후기를 적어 주세요")
    if not store.one("SELECT id FROM apps WHERE tour_id=? AND user_id=? AND status='확정'", (tid, u["id"])):
        raise HTTPException(403, "확정된 신청자만 후기를 쓸 수 있어요")
    if store.one("SELECT id FROM reviews WHERE tour_id=? AND user_id=?", (tid, u["id"])):
        raise HTTPException(409, "이미 후기를 남겼어요")
    store.run("INSERT INTO reviews(tour_id,user_id,rating,text,created) VALUES(?,?,?,?,?)", (tid, u["id"], b.rating, b.text.strip()[:1000], time.time()))
    store.run("UPDATE tours SET popularity=popularity+? WHERE id=?", (b.rating, tid))
    t = store.one("SELECT owner_id, title FROM tours WHERE id=?", (tid,))
    if t:
        notify(t["owner_id"], f"'{t['title']}'에 새 후기가 달렸어요", f"/tour/{tid}")
    changed()
    return {"ok": True}


# ---------- 포스트 ----------


class PostIn(BaseModel):
    title: str
    kind: str = "여행 이야기"
    body: str
    photos: list[str] = []
    region: str = ""
    tags: list[str] = []


@router.post("/posts")
def add_post(b: PostIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if not b.title.strip() or not b.body.strip():
        raise HTTPException(422, "제목과 내용을 적어 주세요")
    tags = [t.strip().lstrip("#")[:12] for t in b.tags if t.strip().lstrip("#")][:5]
    pid = store.run("INSERT INTO posts(owner_id,title,kind,body,photos,hue,created,region,tags) VALUES(?,?,?,?,?,?,?,?,?)",
                    (u["id"], b.title.strip()[:80], (tags[0] if tags else b.kind)[:20], b.body.strip()[:5000], json.dumps(b.photos[:10]), secrets.randbelow(360), time.time(),
                     b.region.strip()[:30], json.dumps(tags, ensure_ascii=False)))
    changed()
    return {"id": str(pid)}


# ---------- 여행 기록 (시군구 지도에 사진을 채운다) ----------


class RecordIn(BaseModel):
    sido: str
    sigungu: str
    photo: str


@router.post("/records")
def add_record(b: RecordIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if not b.sido.strip() or not b.sigungu.strip() or not b.photo.startswith("/files/"):
        raise HTTPException(422, "지역과 사진을 골라 주세요")
    store.run("INSERT INTO records(user_id,sido,sigungu,photo,created) VALUES(?,?,?,?,?) "
              "ON CONFLICT(user_id,sido,sigungu) DO UPDATE SET photo=excluded.photo, created=excluded.created",
              (u["id"], b.sido.strip()[:10], b.sigungu.strip()[:20], b.photo, time.time()))
    changed()
    return {"ok": True}


@router.delete("/records/{rid}")
def del_record(rid: int, authorization: str | None = Header(None)):
    u = need(authorization)
    store.run("DELETE FROM records WHERE id=? AND user_id=?", (rid, u["id"]))
    changed()
    return {"ok": True}


@router.put("/posts/{pid}")
def edit_post(pid: int, b: PostIn, authorization: str | None = Header(None)):
    u = need(authorization)
    p = store.one("SELECT owner_id FROM posts WHERE id=?", (pid,))
    if not p or p["owner_id"] != u["id"]:
        raise HTTPException(403, "내 포스트만 고칠 수 있어요")
    if not b.title.strip() or not b.body.strip():
        raise HTTPException(422, "제목과 내용을 적어 주세요")
    tags = [t.strip().lstrip("#")[:12] for t in b.tags if t.strip().lstrip("#")][:5]
    store.run("UPDATE posts SET title=?,kind=?,body=?,photos=?,region=?,tags=? WHERE id=?",
              (b.title.strip()[:80], (tags[0] if tags else b.kind)[:20], b.body.strip()[:5000], json.dumps(b.photos[:10]), b.region.strip()[:30], json.dumps(tags, ensure_ascii=False), pid))
    changed()
    return {"id": str(pid)}


@router.delete("/posts/{pid}")
def del_post(pid: int, authorization: str | None = Header(None)):
    u = need(authorization)
    p = store.one("SELECT owner_id FROM posts WHERE id=?", (pid,))
    if not p or p["owner_id"] != u["id"]:
        raise HTTPException(403, "내 포스트만 지울 수 있어요")
    for q in ("DELETE FROM likes WHERE post_id=?", "DELETE FROM comments WHERE post_id=?", "DELETE FROM posts WHERE id=?"):
        store.run(q, (pid,))
    changed()
    return {"ok": True}


# ---------- 마지막 위치 (본인이 켠 경우에만, 사람마다 한 건을 덮어쓴다. 앱 안 어디에서도 남에게 보이지 않는다) ----------


class PosIn(BaseModel):
    lat: float
    lng: float


@router.post("/me/location")
def save_pos(b: PosIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if not (-90 <= b.lat <= 90 and -180 <= b.lng <= 180):
        raise HTTPException(422, "위치를 확인해 주세요")
    store.run("INSERT INTO last_pos(user_id,lat,lng,at) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET lat=excluded.lat,lng=excluded.lng,at=excluded.at",
              (u["id"], b.lat, b.lng, time.time()))
    return {"ok": True}


@router.delete("/me/location")
def clear_pos(authorization: str | None = Header(None)):
    u = need(authorization)
    store.run("DELETE FROM last_pos WHERE user_id=?", (u["id"],))
    return {"ok": True}


@router.post("/posts/{pid}/like")
def like(pid: int, authorization: str | None = Header(None)):
    u = need(authorization)
    if store.one("SELECT 1 AS x FROM likes WHERE post_id=? AND user_id=?", (pid, u["id"])):
        store.run("DELETE FROM likes WHERE post_id=? AND user_id=?", (pid, u["id"]))
    else:
        store.run("INSERT INTO likes(post_id,user_id) VALUES(?,?)", (pid, u["id"]))
        p = store.one("SELECT owner_id, title FROM posts WHERE id=?", (pid,))
        if p and p["owner_id"] != u["id"]:
            notify(p["owner_id"], f"{u['name']}님이 '{p['title']}'에 공감했어요", f"/post/{pid}")
    changed()
    return {"ok": True}


class CommentIn(BaseModel):
    text: str


@router.post("/posts/{pid}/comments")
def comment(pid: int, b: CommentIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if not b.text.strip():
        raise HTTPException(422, "댓글을 적어 주세요")
    store.run("INSERT INTO comments(post_id,user_id,text,created) VALUES(?,?,?,?)", (pid, u["id"], b.text.strip()[:500], time.time()))
    p = store.one("SELECT owner_id, title FROM posts WHERE id=?", (pid,))
    if p and p["owner_id"] != u["id"]:
        notify(p["owner_id"], f"{u['name']}님이 '{p['title']}'에 댓글을 남겼어요", f"/post/{pid}")
    changed()
    return {"ok": True}


# ---------- 채팅 ----------

# 플랫폼 밖 거래로 끌고 가는 말은 AI를 기다리지 않고 바로 거른다
OUTSIDE = re.compile(r"계좌|입금|송금|이체|현금|무통장|카톡|카카오톡|오픈\s*채팅|텔레그램|라인\s*아이디|문자로|따로\s*연락|직접\s*결제|개인\s*연락|010[-\s]?\d{3,4}[-\s]?\d{4}")
OUTSIDE_WARN = "앱 밖에서 결제하거나 연락하면 사기를 당해도 보호받기 어려워요. 결제와 연락은 코스모스 안에서만 해 주세요."


def outside_warning(text: str) -> str:
    return OUTSIDE_WARN if OUTSIDE.search(text) else ""


def last_read(room_id: int, uid: int) -> int:
    row = store.one("SELECT last_id FROM reads WHERE room_id=? AND user_id=?", (room_id, uid))
    return row["last_id"] if row else 0


def msg_json(m: dict, me_id: int, other_last: int = 0) -> dict:
    mine = m["sender_id"] == me_id
    # read: 내가 보낸 말을 상대가 읽었는지
    return {"id": str(m["id"]), "mine": mine, "text": m["text"], "at": m["created"] * 1000, "warn": m["warn"] or "", "read": mine and m["id"] <= other_last}


def room_json(r: dict, me_id: int) -> dict:
    other = r["b_id"] if r["a_id"] == me_id else r["a_id"]
    o = store.one("SELECT id, name FROM users WHERE id=?", (other,)) or {"id": other, "name": "알 수 없음"}
    msgs = store.q("SELECT * FROM messages WHERE room_id=? ORDER BY id", (r["id"],))
    other_last, my_last = last_read(r["id"], other), last_read(r["id"], me_id)
    unread = sum(1 for m in msgs if m["sender_id"] != me_id and m["id"] > my_last)
    return {"id": str(r["id"]), "withId": str(o["id"]), "withName": o["name"], "tourTitle": r["tour_title"] or "", "unread": unread,
            "msgs": [msg_json(m, me_id, other_last) for m in msgs]}


@router.get("/rooms")
def rooms(authorization: str | None = Header(None)):
    u = need(authorization)
    rs = store.q("SELECT * FROM rooms WHERE a_id=? OR b_id=? ORDER BY id DESC", (u["id"], u["id"]))
    return {"rooms": [room_json(r, u["id"]) for r in rs]}


class RoomIn(BaseModel):
    withId: int
    tourTitle: str = ""


@router.post("/rooms")
def open_room(b: RoomIn, authorization: str | None = Header(None)):
    u = need(authorization)
    if b.withId == u["id"] or not store.one("SELECT id FROM users WHERE id=?", (b.withId,)):
        raise HTTPException(422, "대화할 수 없는 상대예요")
    r = store.one("SELECT * FROM rooms WHERE ((a_id=? AND b_id=?) OR (a_id=? AND b_id=?)) AND tour_title=?", (u["id"], b.withId, b.withId, u["id"], b.tourTitle))
    rid = r["id"] if r else store.run("INSERT INTO rooms(a_id,b_id,tour_title,created) VALUES(?,?,?,?)", (u["id"], b.withId, b.tourTitle, time.time()))
    return {"id": str(rid)}


class MsgIn(BaseModel):
    text: str


def ai_check(room_id: int, msg_id: int, text: str, members: list[int]) -> None:
    """규칙으로 못 거른 위험한 말을 AI가 뒤늦게 살핀다. 위험하면 양쪽에게 안내를 보낸다."""
    try:
        r = check_safety(text) if llm.enabled() else {"risky": False, "reason": ""}
    except Exception:
        return
    if r["risky"] and r["reason"]:
        store.run("UPDATE messages SET warn=? WHERE id=?", (r["reason"], msg_id))
        hub.push(members, {"t": "warn", "roomId": str(room_id), "msgId": str(msg_id), "warn": r["reason"]})


@router.post("/rooms/{rid}/messages")
def send(rid: int, b: MsgIn, bg: BackgroundTasks, authorization: str | None = Header(None)):
    u = need(authorization)
    r = store.one("SELECT * FROM rooms WHERE id=?", (rid,))
    if not r or u["id"] not in (r["a_id"], r["b_id"]):
        raise HTTPException(403, "내 대화방이 아니에요")
    text = b.text.strip()[:1000]
    if not text:
        raise HTTPException(422, "메시지를 적어 주세요")
    warn = outside_warning(text)
    mid = store.run("INSERT INTO messages(room_id,sender_id,text,warn,created) VALUES(?,?,?,?,?)", (rid, u["id"], text, warn, time.time()))
    members = [r["a_id"], r["b_id"]]
    m = store.one("SELECT * FROM messages WHERE id=?", (mid,))
    other = r["b_id"] if r["a_id"] == u["id"] else r["a_id"]
    for uid in members:
        hub.push([uid], {"t": "msg", "roomId": str(rid), "msg": msg_json(m, uid, last_read(rid, other)), "withName": u["name"] if uid != u["id"] else None})
    notify(other, f"{u['name']}님의 새 메시지: {text[:30]}", f"/chat/{rid}")
    if not warn:
        bg.add_task(ai_check, rid, mid, text, members)
    return {"id": str(mid), "warn": warn}


@router.post("/rooms/{rid}/read")
def read_room(rid: int, authorization: str | None = Header(None)):
    """대화방을 열어 상대의 말을 읽었다고 기록하고, 상대에게 알린다 (상대 화면에 "읽음"이 뜬다)."""
    u = need(authorization)
    r = store.one("SELECT * FROM rooms WHERE id=?", (rid,))
    if not r or u["id"] not in (r["a_id"], r["b_id"]):
        raise HTTPException(403, "내 대화방이 아니에요")
    last = (store.one("SELECT MAX(id) AS m FROM messages WHERE room_id=?", (rid,)) or {}).get("m") or 0
    store.run("INSERT INTO reads(room_id,user_id,last_id) VALUES(?,?,?) ON CONFLICT(room_id,user_id) DO UPDATE SET last_id=excluded.last_id", (rid, u["id"], last))
    other = r["b_id"] if r["a_id"] == u["id"] else r["a_id"]
    hub.push([other], {"t": "read", "roomId": str(rid)})
    return {"ok": True}


# ---------- 알림, 신고, 사진 ----------


@router.get("/notifications")
def notifications(authorization: str | None = Header(None)):
    u = need(authorization)
    rows = store.q("SELECT * FROM notifications WHERE user_id=? ORDER BY id DESC LIMIT 50", (u["id"],))
    return {"items": [{"id": str(n["id"]), "text": n["text"], "link": n["link"], "at": n["created"] * 1000, "read": bool(n["is_read"])} for n in rows]}


@router.post("/notifications/read")
def read_all(authorization: str | None = Header(None)):
    u = need(authorization)
    store.run("UPDATE notifications SET is_read=1 WHERE user_id=?", (u["id"],))
    return {"ok": True}


class ReportIn(BaseModel):
    kind: str
    target: str
    reason: str


@router.post("/reports")
def report(b: ReportIn, authorization: str | None = Header(None)):
    u = need(authorization)
    store.run("INSERT INTO reports(user_id,kind,target,reason,created) VALUES(?,?,?,?,?)", (u["id"], b.kind[:20], b.target[:40], b.reason[:200], time.time()))
    return {"ok": True}


@router.post("/upload")
def upload(file: UploadFile = File(...), authorization: str | None = Header(None)):
    need(authorization)
    ext = os.path.splitext(file.filename or "")[1].lower()
    video = ext in (".mp4", ".mov", ".m4v")
    if not video and ext not in (".jpg", ".jpeg", ".png", ".webp", ".heic"):
        ext = ".jpg"
    cap = (50 if video else 8) * 1024 * 1024
    data = file.file.read(cap + 1)
    if len(data) > cap:
        raise HTTPException(413, "동영상이 너무 커요 (50MB까지)" if video else "사진이 너무 커요 (8MB까지)")
    name = secrets.token_hex(12) + ext
    with open(os.path.join(UPLOADS, name), "wb") as f:
        f.write(data)
    return {"url": f"/files/{name}"}
