from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel

from services import llm
from services.plan import organize_plan
from services.safety import check_safety

load_dotenv()
app = FastAPI(title="코스모스")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


@app.get("/health")
def health():
    return {"status": "ok", "app": "coursemos", "ai": llm.enabled()}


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


# 번역, 투어 매칭은 여기에 라우트로 추가한다.
