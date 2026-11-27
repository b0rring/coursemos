import json

from fastapi import HTTPException

from services import llm

SCHEMA = {
    "type": "object",
    "properties": {"risky": {"type": "boolean"}, "reason": {"type": "string"}},
    "required": ["risky", "reason"],
}

PROMPT = """투어 플랫폼의 채팅 메시지가 위험한지 살펴보세요. 아래 경우만 risky=true로 하세요.
- 플랫폼 밖 결제나 계좌 이체를 요구함
- 비밀번호, 인증번호, 신분증 사진 같은 민감한 정보를 달라고 함
- 사람이 없는 외진 곳이나 늦은 밤에 단둘이 만나자고 하는 등 안전이 걱정되는 약속
- 협박, 욕설, 성적인 말
평범한 문의(일정, 가격, 집결 장소, 인원)는 risky=false입니다. 확실하지 않으면 false로 하세요.
risky=true이면 reason에 보내는 사람과 받는 사람 모두에게 보여 줄 짧은 안내를 쉬운 우리말 한 문장으로 쓰고, 아니면 빈 글자로 두세요.

[메시지]
{text}"""


def check_safety(text: str) -> dict:
    text = text.strip()[:1000]
    if not text:
        return {"risky": False, "reason": ""}
    if not llm.enabled():
        raise HTTPException(503, "AI 키가 설정되지 않았어요")
    try:
        d = json.loads(llm.ask(PROMPT.format(text=text), [], SCHEMA))
    except json.JSONDecodeError:
        raise HTTPException(502, "AI 답을 읽지 못했어요")
    risky = bool(d.get("risky"))
    return {"risky": risky, "reason": str(d.get("reason", "")).strip() if risky else ""}
