import asyncio
import json

from fastapi import WebSocket

# 실시간 알림 허브: 로그인한 사람마다 웹소켓 연결을 들고 있다가 이벤트를 밀어 준다.
_conns: dict[int, list[WebSocket]] = {}
_loop: asyncio.AbstractEventLoop | None = None


def bind_loop(loop: asyncio.AbstractEventLoop) -> None:
    global _loop
    _loop = loop


async def connect(user_id: int, ws: WebSocket) -> None:
    await ws.accept()
    _conns.setdefault(user_id, []).append(ws)


def disconnect(user_id: int, ws: WebSocket) -> None:
    if ws in _conns.get(user_id, []):
        _conns[user_id].remove(ws)


async def _send(targets: list[WebSocket], payload: str) -> None:
    for ws in targets:
        try:
            await ws.send_text(payload)
        except Exception:
            pass  # 끊긴 연결은 disconnect가 정리한다


def push(user_ids: list[int] | None, event: dict) -> None:
    """user_ids에게 이벤트를 보낸다 (None이면 접속한 모든 사람). 일반 def 엔드포인트(스레드)에서 불러도 된다."""
    if _loop is None:
        return
    targets = [ws for uid, lst in _conns.items() if user_ids is None or uid in user_ids for ws in lst]
    if targets:
        asyncio.run_coroutine_threadsafe(_send(targets, json.dumps(event, ensure_ascii=False)), _loop)
