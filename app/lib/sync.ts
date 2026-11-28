import { BASE, api, getToken } from './net';
import { get, patch } from './state';
import type { Application, Msg, Note, Post, PublicUser, Review, Room, Tour, TravelRecord, TravelRequest } from './types';

// 서버의 내용을 앱으로 가져오고, 실시간 연결(웹소켓)로 바뀐 것을 따라간다.
let timer: ReturnType<typeof setTimeout> | null = null;

export async function refreshAll() {
  try {
    const s = await api<{ tours: Tour[]; reviews: Review[]; posts: Post[]; apps: Application[]; users: PublicUser[]; records: TravelRecord[]; myFavs: string[]; requests: TravelRequest[] }>('/sync');
    patch({ ...s, online: true, loaded: true });
    if (getToken()) {
      const [r, n] = await Promise.all([api<{ rooms: Room[] }>('/rooms'), api<{ items: Note[] }>('/notifications')]);
      patch({ rooms: r.rooms, notes: n.items });
    }
  } catch {
    patch({ online: false, loaded: true });
  }
}

// 짧은 시간에 여러 번 바뀌어도 한 번만 불러온다
const soon = () => {
  if (timer) clearTimeout(timer);
  timer = setTimeout(refreshAll, 300);
};

let ws: WebSocket | null = null;
let ping: ReturnType<typeof setInterval> | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let wanted = false;

export function connect() {
  wanted = true;
  const t = getToken();
  if (!t || ws) return;
  ws = new WebSocket(`${BASE.replace(/^http/, 'ws')}/ws?token=${encodeURIComponent(t)}`);
  ws.onopen = () => {
    ping = setInterval(() => ws?.send('ping'), 25000);
    refreshAll(); // 끊겨 있던 동안 놓친 것을 채운다
  };
  ws.onmessage = (e) => {
    try {
      const m = JSON.parse(String(e.data));
      if (m.t === 'changed') soon();
      else if (m.t === 'notify') {
        const n = m.n as Note;
        patch({ notes: [n, ...get().notes.filter((x) => x.id !== n.id)], toast: n });
      } else if (m.t === 'msg') {
        const room = get().rooms.find((r) => r.id === m.roomId);
        if (!room) return void refreshAll(); // 처음 받는 대화방
        const msg = m.msg as Msg;
        if (!room.msgs.some((x) => x.id === msg.id)) patch({ rooms: get().rooms.map((r) => (r.id === room.id ? { ...r, unread: r.unread + (msg.mine ? 0 : 1), msgs: [...r.msgs, msg] } : r)) });
      } else if (m.t === 'read') {
        soon(); // 상대가 읽었으니 내가 보낸 말에 읽음이 뜨게 다시 불러온다
      } else if (m.t === 'warn') {
        patch({ rooms: get().rooms.map((r) => (r.id === m.roomId ? { ...r, msgs: r.msgs.map((x) => (x.id === m.msgId ? { ...x, warn: m.warn } : x)) } : r)) });
      }
    } catch {}
  };
  ws.onclose = () => {
    if (ping) clearInterval(ping);
    ws = null;
    if (wanted && getToken()) retry = setTimeout(connect, 3000); // 끊기면 다시 붙는다
  };
  ws.onerror = () => ws?.close();
}

export function disconnect() {
  wanted = false;
  if (retry) clearTimeout(retry);
  if (ping) clearInterval(ping);
  ws?.close();
  ws = null;
}

// 로그아웃하면 내 것(신청, 대화, 알림)을 비운다
export function clearPrivate() {
  patch({ apps: [], rooms: [], notes: [], toast: null });
}
