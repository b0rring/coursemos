import { useSyncExternalStore } from 'react';
import type { Application, Note, Post, PublicUser, Review, Room, Tour, TravelRecord, TravelRequest } from './types';

// 서버에서 받아 온 내용을 담아 두는 곳. 화면은 아래 훅으로 읽고, 바꾸는 일은 sync.ts가 한다.
export type State = {
  tours: Tour[];
  apps: Application[];
  reviews: Review[];
  posts: Post[];
  users: PublicUser[];
  records: TravelRecord[];
  myFavs: string[]; // 내가 찜한 투어 id
  requests: TravelRequest[];
  rooms: Room[];
  notes: Note[];
  online: boolean; // 서버에 연결됐는지
  loaded: boolean; // 처음 불러왔는지
  toast: Note | null; // 막 도착한 알림 (잠깐 보여 준다)
};

let st: State = { tours: [], apps: [], reviews: [], posts: [], users: [], records: [], myFavs: [], requests: [], rooms: [], notes: [], online: true, loaded: false, toast: null };
const subs = new Set<() => void>();

export function patch(p: Partial<State>) {
  st = { ...st, ...p };
  subs.forEach((f) => f());
}
export const get = () => st;

const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));
export function useStore<K extends keyof State>(k: K): State[K] {
  return useSyncExternalStore(sub, () => st[k]);
}
