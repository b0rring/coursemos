import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Msg = { id: string; mine: boolean; text: string; at: number; warn?: string }; // warn: AI가 찾은 주의 내용
export type Room = { id: string; owner: string; with: string; tourTitle?: string; msgs: Msg[] };

const KEY = 'localtour.chat.v1';
let rooms: Room[] = [];
const subs = new Set<() => void>();
const emit = () => {
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, JSON.stringify(rooms)).catch(() => {});
};
AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) (rooms = JSON.parse(raw)), subs.forEach((f) => f());
  })
  .catch(() => {});
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export const useRooms = () => useSyncExternalStore(sub, () => rooms);

// 같은 사람, 같은 투어로 이미 만든 방이 있으면 그 방을 쓴다
export function openRoom(owner: string, who: string, tourTitle?: string): string {
  const found = rooms.find((r) => r.owner === owner && r.with === who && r.tourTitle === tourTitle);
  if (found) return found.id;
  const id = 'r' + Date.now();
  rooms = [{ id, owner, with: who, tourTitle, msgs: [] }, ...rooms];
  emit();
  return id;
}

export function sendMsg(roomId: string, text: string): string {
  const id = 'm' + Date.now();
  rooms = rooms.map((r) => (r.id === roomId ? { ...r, msgs: [...r.msgs, { id, mine: true, text, at: Date.now() }] } : r));
  emit();
  return id;
}

export function warnMsg(roomId: string, msgId: string, warn: string) {
  rooms = rooms.map((r) => (r.id === roomId ? { ...r, msgs: r.msgs.map((m) => (m.id === msgId ? { ...m, warn } : m)) } : r));
  emit();
}
