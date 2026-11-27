import json

from fastapi import HTTPException

from services import llm

SCHEMA = {
    "type": "object",
    "properties": {
        "picks": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"id": {"type": "string"}, "reason": {"type": "string"}},
                "required": ["id", "reason"],
            },
        }
    },
    "required": ["picks"],
}

PROMPT = """여행자가 원하는 것에 가장 잘 맞는 투어를 아래 목록에서 골라 주세요.

규칙:
- 목록에 있는 투어의 id만 쓰세요. 없는 투어를 지어내지 마세요.
- 잘 맞는 순서로 최대 5개. 전혀 맞지 않으면 빈 배열로 두세요.
- reason에는 왜 맞는지 목록에 적힌 사실(지역, 금액, 기간, 일정)을 근거로 쉬운 우리말 한 문장으로 쓰세요.
- 금액이나 지역 같은 조건을 어기는 투어는 고르지 마세요.

[여행자가 원하는 것]
{query}

[투어 목록]
{items}"""


def match_tours(query: str, tours: list[dict]) -> dict:
    query = query.strip()[:300]
    if not query:
        raise HTTPException(422, "원하는 여행을 적어 주세요")
    if not tours:
        return {"picks": []}
    if not llm.enabled():
        raise HTTPException(503, "AI 키가 설정되지 않았어요")
    tours = tours[:40]
    ids = {str(t.get("id")) for t in tours}
    items = "\n".join(
        f'id={t.get("id")} | {t.get("type")} | {t.get("region")} | {t.get("price")}원 | {t.get("days")} | {str(t.get("title"))[:60]} | {str(t.get("plan"))[:150]}'.replace("\n", " ")
        for t in tours
    )
    try:
        picks = json.loads(llm.ask(PROMPT.format(query=query, items=items), [], SCHEMA)).get("picks", [])
    except json.JSONDecodeError:
        raise HTTPException(502, "AI 답을 읽지 못했어요")
    seen, out = set(), []
    for p in picks:
        pid = str(p.get("id"))
        if pid in ids and pid not in seen and str(p.get("reason", "")).strip():
            seen.add(pid)
            out.append({"id": pid, "reason": str(p["reason"]).strip()})
    return {"picks": out[:5]}
