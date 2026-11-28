import { api } from './net';
import { get, patch, useStore } from './state';
import { refreshAll } from './sync';

export type { Msg, Room } from './types';

export const useRooms = () => useStore('rooms');

// 상대와 이 투어로 이미 만든 방이 있으면 그 방을 쓴다 (서버가 알아서 찾는다)
export async function openRoom(withId: string, tourTitle = ''): Promise<string> {
  const r = await api<{ id: string }>('/rooms', { body: { withId: Number(withId), tourTitle } });
  await refreshAll();
  return r.id;
}

export async function leaveRoom(roomId: string) {
  await api(`/rooms/${roomId}/leave`, { body: {} });
  await refreshAll();
}

// 보내면 서버가 상대에게 바로 전달하고, 앱 밖 결제와 연락을 유도하는 말은 양쪽에게 경고를 붙인다
export async function sendMsg(roomId: string, text: string) {
  const r = await api<{ id: string; warn: string }>(`/rooms/${roomId}/messages`, { body: { text } });
  const rooms = get().rooms;
  const msg = { id: r.id, mine: true, text, at: Date.now(), warn: r.warn, read: false };
  // 실시간 메시지가 먼저 도착했을 수도 있어서 같은 id는 한 번만 넣는다
  patch({ rooms: rooms.map((x) => (x.id === roomId && !x.msgs.some((m) => m.id === r.id) ? { ...x, msgs: [...x.msgs, msg] } : x)) });
}

// 대화방을 열어 읽었다고 알린다 (상대 화면에 읽음이 뜬다)
export async function markRead(roomId: string) {
  await api(`/rooms/${roomId}/read`, { body: {} });
  await refreshAll();
}
