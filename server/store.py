import hashlib
import json
import os
import secrets
import sqlite3
import threading
import time

# 해커톤용 저장소: 파일 하나짜리 SQLite. 서버 폴더에 coursemos.db로 생긴다 (git에는 올리지 않는다).
PATH = os.path.join(os.path.dirname(__file__), "coursemos.db")
_lock = threading.RLock()
_conn = sqlite3.connect(PATH, check_same_thread=False)
_conn.row_factory = sqlite3.Row
_conn.execute("PRAGMA journal_mode=WAL")

SCHEMA = """
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, email TEXT UNIQUE, name TEXT, salt TEXT, hash TEXT, created REAL);
CREATE TABLE IF NOT EXISTS tokens(token TEXT PRIMARY KEY, user_id INTEGER);
CREATE TABLE IF NOT EXISTS tours(id INTEGER PRIMARY KEY, owner_id INTEGER, title TEXT, region TEXT, price INTEGER, days TEXT, capacity INTEGER,
  plan TEXT, business INTEGER, popularity INTEGER DEFAULT 0, hue INTEGER, photos TEXT, stops TEXT, weekdays TEXT, created REAL);
CREATE TABLE IF NOT EXISTS apps(id INTEGER PRIMARY KEY, tour_id INTEGER, user_id INTEGER, people INTEGER, status TEXT, created REAL);
CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, tour_id INTEGER, user_id INTEGER, rating INTEGER, text TEXT, created REAL);
CREATE TABLE IF NOT EXISTS posts(id INTEGER PRIMARY KEY, owner_id INTEGER, title TEXT, kind TEXT, body TEXT, photos TEXT, hue INTEGER, created REAL);
CREATE TABLE IF NOT EXISTS records(id INTEGER PRIMARY KEY, user_id INTEGER, sido TEXT, sigungu TEXT, photo TEXT, created REAL, UNIQUE(user_id, sido, sigungu));
CREATE TABLE IF NOT EXISTS last_pos(user_id INTEGER PRIMARY KEY, lat REAL, lng REAL, at REAL);
CREATE TABLE IF NOT EXISTS favs(user_id INTEGER, tour_id INTEGER, PRIMARY KEY(user_id, tour_id));
CREATE TABLE IF NOT EXISTS room_left(room_id INTEGER, user_id INTEGER, PRIMARY KEY(room_id, user_id));
CREATE TABLE IF NOT EXISTS requests(id INTEGER PRIMARY KEY, owner_id INTEGER, region TEXT, title TEXT, body TEXT, tdate TEXT, days TEXT, budget INTEGER, people INTEGER, closed INTEGER DEFAULT 0, created REAL);
CREATE TABLE IF NOT EXISTS likes(post_id INTEGER, user_id INTEGER, PRIMARY KEY(post_id, user_id));
CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY, post_id INTEGER, user_id INTEGER, text TEXT, created REAL);
CREATE TABLE IF NOT EXISTS rooms(id INTEGER PRIMARY KEY, a_id INTEGER, b_id INTEGER, tour_title TEXT, created REAL);
CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY, room_id INTEGER, sender_id INTEGER, text TEXT, warn TEXT DEFAULT '', created REAL);
CREATE TABLE IF NOT EXISTS reads(room_id INTEGER, user_id INTEGER, last_id INTEGER, PRIMARY KEY(room_id, user_id));
CREATE TABLE IF NOT EXISTS notifications(id INTEGER PRIMARY KEY, user_id INTEGER, text TEXT, link TEXT, is_read INTEGER DEFAULT 0, created REAL);
CREATE TABLE IF NOT EXISTS reports(id INTEGER PRIMARY KEY, user_id INTEGER, kind TEXT, target TEXT, reason TEXT, created REAL);
"""
with _lock:
    _conn.executescript(SCHEMA)
    # 나중에 늘린 칸: 이미 있으면 건너뛴다
    for sql in (
        "ALTER TABLE posts ADD COLUMN region TEXT DEFAULT ''",
        "ALTER TABLE posts ADD COLUMN tags TEXT DEFAULT '[]'",
        "ALTER TABLE users ADD COLUMN bio TEXT DEFAULT ''",
        "ALTER TABLE users ADD COLUMN avatar TEXT DEFAULT ''",
        "ALTER TABLE tours ADD COLUMN tdate TEXT DEFAULT ''",
        "ALTER TABLE tours ADD COLUMN ttime TEXT DEFAULT ''",
        "ALTER TABLE apps ADD COLUMN amount INTEGER DEFAULT 0",
        "ALTER TABLE apps ADD COLUMN method TEXT DEFAULT ''",
        "ALTER TABLE requests ADD COLUMN tfrom TEXT DEFAULT ''",
        "ALTER TABLE requests ADD COLUMN tto TEXT DEFAULT ''",
        "ALTER TABLE requests ADD COLUMN photos TEXT DEFAULT '[]'",
    ):
        try:
            _conn.execute(sql)
        except sqlite3.OperationalError:
            pass
    _conn.commit()


def q(sql: str, args: tuple = ()) -> list[dict]:
    with _lock:
        rows = [dict(r) for r in _conn.execute(sql, args).fetchall()]
        _conn.commit()
        return rows


def run(sql: str, args: tuple = ()) -> int:
    with _lock:
        cur = _conn.execute(sql, args)
        _conn.commit()
        return cur.lastrowid or 0


def one(sql: str, args: tuple = ()) -> dict | None:
    rows = q(sql, args)
    return rows[0] if rows else None


def hash_pw(pw: str, salt: str) -> str:
    return hashlib.pbkdf2_hmac("sha256", pw.encode(), salt.encode(), 100_000).hex()


def create_user(email: str, name: str, pw: str) -> int:
    salt = secrets.token_hex(8)
    return run("INSERT INTO users(email,name,salt,hash,created) VALUES(?,?,?,?,?)", (email, name, salt, hash_pw(pw, salt), time.time()))


def new_token(user_id: int) -> str:
    t = secrets.token_urlsafe(24)
    run("INSERT INTO tokens(token,user_id) VALUES(?,?)", (t, user_id))
    return t


def seed() -> None:
    """처음 한 번만 샘플 진행자와 투어와 포스트를 넣는다. 샘플 계정은 비밀번호를 알 수 없어 로그인할 수 없다."""
    if one("SELECT id FROM users LIMIT 1"):
        return
    now = time.time()
    ids = {n: create_user(f"sample{i}@coursemos.local", n, secrets.token_hex(16)) for i, n in enumerate(["하늘이네", "바람길 여행사", "민수", "파도소리"])}
    tours = [
        ("하늘이네", "현지인과 걷는 전주 한옥마을 골목", "전주", 25000, "당일", 6, "10:00 남부시장 집결\n11:00 골목 산책과 사진\n12:30 현지 맛집 점심(각자 부담)\n14:00 해산", 0, 482, 210, [{"name": "남부시장", "lat": 35.8140, "lng": 127.1480}, {"name": "한옥마을 골목", "lat": 35.8148, "lng": 127.1520}, {"name": "점심 맛집", "lat": 35.8156, "lng": 127.1537}], [0, 6]),
        ("바람길 여행사", "제주 동쪽 해안도로 드라이브 투어", "제주", 68000, "당일", 4, "09:00 숙소 픽업\n10:00 성산일출봉 앞 카페\n13:00 해녀 식당 점심\n16:00 숙소 도착", 1, 1320, 170, [{"name": "성산일출봉 앞 카페", "lat": 33.4584, "lng": 126.9425}, {"name": "해녀 식당", "lat": 33.4637, "lng": 126.9306}], [0, 1, 2, 3, 4, 5, 6]),
        ("민수", "부산 영도 숨은 카페와 노을 산책", "부산", 19000, "당일", 8, "15:00 흰여울문화마을\n16:30 카페 투어\n18:00 노을 보며 산책", 0, 215, 20, [], [0, 5, 6]),
        ("파도소리", "강릉 1박 2일 바다와 커피", "강릉", 98000, "1박 2일", 5, "1일차 안목해변 커피, 순두부 점심, 숙소 체크인\n2일차 일출, 해변 산책, 해산", 1, 760, 190, [], [5, 6]),
    ]
    for host, title, region, price, days, cap, plan, biz, pop, hue, stops, wd in tours:
        run("INSERT INTO tours(owner_id,title,region,price,days,capacity,plan,business,popularity,hue,photos,stops,weekdays,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
            (ids[host], title, region, price, days, cap, plan, biz, pop, hue, "[]", json.dumps(stops, ensure_ascii=False), json.dumps(wd), now))
    posts = [
        ("하늘이네", "전주 한옥마을, 사람 없는 시간대", "팁", "주말 오전 9시 전에 가면 골목이 한적해요. 남부시장에서 아침을 먹고 올라가는 코스를 제일 좋아해요.", 210),
        ("바람길 여행사", "제주 1박 2일 일정 짜는 법", "팁", "동쪽과 서쪽을 한 번에 보려 하지 마세요. 하루에 한쪽만 돌면 훨씬 여유로워요.", 170),
        ("민수", "부산 여행 계획 상담해 드려요", "상담", "부산 3박 4일 일정 고민 중이면 댓글 남겨 주세요. 아는 만큼 도울게요.", 20),
    ]
    for i, (host, title, kind, body, hue) in enumerate(posts):
        run("INSERT INTO posts(owner_id,title,kind,body,photos,hue,created) VALUES(?,?,?,?,?,?,?)", (ids[host], title, kind, body, "[]", hue, now - (i + 2) * 86400))
