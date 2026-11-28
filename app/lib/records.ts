import { api, uploadPhoto } from './net';
import { parseRegion } from './regions';
import { useStore } from './state';
import { refreshAll } from './sync';
import type { Post } from './types';

export type { TravelRecord } from './types';

export const useRecords = () => useStore('records');
export const cellKey = (sido: string, sigungu: string) => `${sido}|${sigungu}`;

// 사진을 올려 시군구 한 칸을 채운다 (같은 칸에 다시 올리면 바뀐다)
export async function addRecord(sido: string, sigungu: string, uri: string) {
  const photo = await uploadPhoto(uri);
  await api('/records', { body: { sido, sigungu, photo } });
  await refreshAll();
}

export async function delRecord(id: string) {
  await api(`/records/${id}`, { method: 'DELETE' });
  await refreshAll();
}

// 포스트를 시군구 칸별로 모은다. 지역을 시군구까지 못 찾은 포스트는 시도 칸(sigungu '')에 든다.
export function postsByCell(posts: Post[]): Map<string, Post[]> {
  const m = new Map<string, Post[]>();
  for (const p of posts) {
    const r = parseRegion(p.region || '');
    if (!r) continue;
    const k = cellKey(r.sido, r.sigungu);
    m.set(k, [...(m.get(k) ?? []), p]);
  }
  return m;
}
