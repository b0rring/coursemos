import json

from fastapi import HTTPException

from services import llm

LANGS = {"ko": "한국어", "en": "영어", "ja": "일본어", "zh": "중국어(간체)"}

SCHEMA = {"type": "object", "properties": {"items": {"type": "array", "items": {"type": "string"}}}, "required": ["items"]}

PROMPT = """아래 글들을 {lang}로 번역하세요.

규칙:
- 입력과 같은 개수, 같은 순서로 items에 담으세요. 줄바꿈과 시간 표기(10:00)는 그대로 두세요.
- 뜻을 바꾸거나 덧붙이거나 빼지 마세요. 이미 {lang}이면 그대로 두세요.
- 사람 이름, 가게 이름, 지명은 번역하지 말고 원래 이름을 쓰되, 필요하면 발음이나 병기를 괄호로 덧붙이세요.

{numbered}"""


def translate(texts: list[str], target: str) -> dict:
    if target not in LANGS:
        raise HTTPException(422, "지원하지 않는 언어예요")
    texts = [t.strip()[:2000] for t in texts[:20]]
    if not any(texts):
        return {"items": texts}
    if not llm.enabled():
        raise HTTPException(503, "AI 키가 설정되지 않았어요")
    numbered = "\n".join(f"[{i}]\n{t}" for i, t in enumerate(texts))
    try:
        items = json.loads(llm.ask(PROMPT.format(lang=LANGS[target], numbered=numbered), [], SCHEMA)).get("items", [])
    except json.JSONDecodeError:
        raise HTTPException(502, "AI 답을 읽지 못했어요")
    if len(items) != len(texts):  # 개수가 어긋나면 엉뚱한 글에 붙을 수 있어서 쓰지 않는다
        raise HTTPException(502, "번역 결과가 맞지 않아요")
    return {"items": [str(t) for t in items]}
