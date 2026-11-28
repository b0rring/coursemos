import asyncio
import os

from dotenv import load_dotenv
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

import hub
import store
from routes import UPLOADS, router, user_from
from services import llm
from services.match import match_tours
from services.plan import organize_plan
from services.censor import check as censor
from services.safety import check_safety

load_dotenv()
app = FastAPI(title="코스모스")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
app.include_router(router)


@app.exception_handler(RequestValidationError)
async def bad_request(req: Request, exc: RequestValidationError):
    print("422", req.method, req.url.path, req.headers.get("content-type"), exc.errors()[:2])
    return JSONResponse(status_code=422, content={"detail": "요청 형식이 맞지 않아요. 앱을 최신으로 다시 열어 주세요"})


app.mount("/files", StaticFiles(directory=UPLOADS), name="files")  # 올린 사진


@app.on_event("startup")
async def startup():
    hub.bind_loop(asyncio.get_running_loop())
    store.seed()


@app.websocket("/ws")
async def ws(socket: WebSocket, token: str = ""):
    """로그인한 사람의 실시간 연결: 새 메시지, 알림, 목록 변경을 밀어 준다."""
    user = user_from(token)
    if not user:
        await socket.close(code=4401)
        return
    await hub.connect(user["id"], socket)
    try:
        while True:
            await socket.receive_text()  # 앱이 보내는 핑을 받아 연결을 유지한다
    except WebSocketDisconnect:
        pass
    finally:
        hub.disconnect(user["id"], socket)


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
    # 규칙으로 걸리는 것은 AI를 기다리지 않고 바로 알리고, AI가 안 될 때도 규칙 결과로 답한다
    bad = censor(body.text)
    if bad:
        return {"risky": True, "reason": bad["message"], "by": "rules"}
    try:
        return check_safety(body.text)
    except Exception:
        return {"risky": False, "reason": "", "by": "rules"}


class MatchIn(BaseModel):
    query: str
    tours: list[dict]  # [{id, region, price, days, title, plan}]


@app.post("/match")
def match(body: MatchIn):
    return match_tours(body.query, body.tours)
