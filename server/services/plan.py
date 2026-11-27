import json

from fastapi import HTTPException

from services import llm

SCHEMA = {
    "type": "object",
    "properties": {
        "items": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"time": {"type": "string"}, "text": {"type": "string"}},
                "required": ["time", "text"],
            },
        },
        "tips": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["items", "tips"],
}

PROMPT = """투어 진행자가 대충 적은 투어 일정을 손님이 읽기 쉬운 시간표로 정리하세요.

규칙:
- items: 시간순 일정. time은 "10:00"처럼 24시간 표기, 하루가 여럿이면 "1일차 10:00"처럼. text는 한 줄로 짧게.
- 적힌 내용만 쓰세요. 없는 장소, 가격, 시간을 지어내지 마세요. 시간이 안 적힌 것은 적힌 순서를 지키고 time을 빈 글자로 두세요.
- tips: 손님이 알아 두면 좋은 점(집결 장소, 준비물, 비용 부담 등)이 적혀 있을 때만 짧게 넣고, 없으면 빈 배열.
- 쉬운 우리말로 쓰세요.

[투어 이름] {title}
[진행자가 적은 일정]
{text}"""


def organize_plan(title: str, text: str) -> dict:
    text = text.strip()[:3000]
    if not text:
        raise HTTPException(422, "일정을 적어 주세요")
    if not llm.enabled():
        raise HTTPException(503, "AI 키가 설정되지 않았어요")
    try:
        data = json.loads(llm.ask(PROMPT.format(title=title.strip()[:100] or "(없음)", text=text), [], SCHEMA))
    except json.JSONDecodeError:
        raise HTTPException(502, "AI 답을 읽지 못했어요")
    items = [i for i in data.get("items", []) if str(i.get("text", "")).strip()]
    if not items:
        raise HTTPException(422, "일정을 알아보지 못했어요")
    return {"items": items, "tips": [t for t in data.get("tips", []) if str(t).strip()]}
