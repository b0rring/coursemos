import os

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel

from services import llm
from services.match import match_tours
from services.plan import organize_plan
from services.safety import check_safety
from services.translate import translate

load_dotenv()
app = FastAPI(title="코스모스")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    return {"status": "ok", "app": "coursemos", "ai": llm.enabled()}


@app.get("/config")
def config():
    # 카카오 지도 JS 키는 도메인(http://localhost)으로 제한되는 공개용 키라 앱에 내려줘도 된다
    return {"kakaoKey": os.getenv("KAKAO_JS_KEY", "")}


class PlanIn(BaseModel):
    title: str = ""
    text: str


# AI 호출은 몇 초 걸리는 동기 함수라 async가 아닌 일반 def로 둔다.
@app.post("/plan")
def plan(body: PlanIn):
    return organize_plan(body.title, body.text)


class SafetyIn(BaseModel):
    text: str


@app.post("/safety")
def safety(body: SafetyIn):
    return check_safety(body.text)


class TranslateIn(BaseModel):
    texts: list[str]
    target: str  # ko, en, ja, zh


@app.post("/translate")
def translate_texts(body: TranslateIn):
    return translate(body.texts, body.target)


class MatchIn(BaseModel):
    query: str
    tours: list[dict]  # [{id, type, region, price, days, title, plan}]


@app.post("/match")
def match(body: MatchIn):
    return match_tours(body.query, body.tours)
