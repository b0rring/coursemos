"""AI 없이 돌아가는 최소한의 검열. 규칙이 정해진 개인정보(주민등록번호, 카드번호, 전화번호, 계좌번호, 이메일, 외부 연락 링크)를 글자 모양만으로 찾는다.
앱(app/lib/censor.ts)에도 같은 규칙이 있어서 보내기 전에 먼저 막고, 서버는 앱을 거치지 않은 요청까지 한 번 더 막는다."""
import re

# 공일공처럼 한글로 풀어 쓴 숫자도 숫자로 본다 (숫자 9자 이상이 이어질 때만 살핀다)
KO = {"공": "0", "영": "0", "일": "1", "이": "2", "삼": "3", "사": "4", "오": "5", "육": "6", "륙": "6", "칠": "7", "팔": "8", "구": "9"}
RUN = re.compile(r"[0-9공영일이삼사오육칠팔구](?:[\s\-.·_/]{0,2}[0-9공영일이삼사오육칠팔구]){8,}")
BANK = re.compile(r"계좌|은행|국민|신한|우리|하나|농협|기업|카카오뱅크|토스뱅크|케이뱅크|입금|송금|이체")
EMAIL = re.compile(r"[\w.+-]+\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)+")
LINK = re.compile(r"open\.kakao\.com|t\.me/|line\.me|wa\.me|bit\.ly|https?://", re.I)

MESSAGES = {
    "rrn": "주민등록번호로 보이는 숫자는 보낼 수 없어요. 신분증 번호는 안전을 위해 어디에도 적지 말아 주세요.",
    "card": "카드번호로 보이는 숫자는 보낼 수 없어요. 결제는 앱 안에서만 해 주세요.",
    "phone": "전화번호는 보낼 수 없어요. 연락은 코스모스 채팅 안에서만 해 주세요.",
    "account": "계좌번호로 보이는 숫자는 보낼 수 없어요. 앱 밖 송금은 사기를 당해도 보호받기 어려워요.",
    "email": "이메일 주소는 보낼 수 없어요. 연락은 코스모스 채팅 안에서만 해 주세요.",
    "link": "외부 메신저나 링크는 보낼 수 없어요. 연락은 코스모스 채팅 안에서만 해 주세요.",
}


def _digits(run: str) -> str:
    return "".join(KO.get(c, c) for c in run if c.isalnum())


def _kind(run: str, text: str) -> str | None:
    d = _digits(run)
    if not d.isdigit() or not re.search(r"[0-9공영]", run):
        return None
    n = len(d)
    if n == 13 and d[6] in "1234" and 1 <= int(d[2:4]) <= 12 and 1 <= int(d[4:6]) <= 31:
        return "rrn"
    if n == 16:
        return "card"
    if (n in (10, 11) and d.startswith("01")) or (9 <= n <= 11 and re.match(r"0(2|[3-6]\d)", d)):
        return "phone"
    if 10 <= n <= 14 and (run.count("-") >= 2 or BANK.search(text)):
        return "account"
    return None


def check(text: str) -> dict | None:
    """막아야 하면 {"kind", "message"}, 아니면 None."""
    for m in RUN.finditer(text):
        k = _kind(m.group(), text)
        if k:
            return {"kind": k, "message": MESSAGES[k]}
    if EMAIL.search(text):
        return {"kind": "email", "message": MESSAGES["email"]}
    if LINK.search(text):
        return {"kind": "link", "message": MESSAGES["link"]}
    return None


if __name__ == "__main__":
    ok = ["12월 5일 14시 30분에 만나요", "금액은 24,000원이고 2명이에요", "20261205 출발", "사진은 3시 이후가 좋아요", "오늘 이사 오는 날이에요"]
    bad = {
        "rrn": ["900101-1234567", "9001011234567", "제 번호는 900101 1234567"],
        "card": ["1234-5678-9012-3456"],
        "phone": ["010-1234-5678", "01012345678", "공일공 일이삼사 오육칠팔", "02-123-4567", "010 1234 5678"],
        "account": ["110-123-456789", "국민 12345678901234"],
        "email": ["abc@naver.com"],
        "link": ["https://open.kakao.com/o/abc"],
    }
    for t in ok:
        assert check(t) is None, t
    for k, ts in bad.items():
        for t in ts:
            r = check(t)
            assert r and r["kind"] == k, (k, t, r)
    print("censor ok")
