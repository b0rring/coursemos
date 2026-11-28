import { api, uploadPhoto } from './net';
import { useStore } from './state';
import { refreshAll } from './sync';
import type { TravelRequest } from './types';

export type { TravelRequest } from './types';
export const useRequests = () => useStore('requests');

export type NewRequest = Omit<TravelRequest, 'id' | 'ownerId' | 'owner' | 'closed' | 'at'>;

export async function addRequest(r: NewRequest): Promise<string> {
  const photos = await Promise.all(r.photos.map(uploadPhoto));
  const res = await api<{ id: string }>('/requests', { body: { ...r, photos } });
  await refreshAll();
  return res.id;
}

export async function toggleClosed(id: string) {
  await api(`/requests/${id}/close`, { body: {} });
  await refreshAll();
}

export async function deleteRequest(id: string) {
  await api(`/requests/${id}`, { method: 'DELETE' });
  await refreshAll();
}

// 진행자가 제안하기: 구인글 쓴 사람과의 대화방이 열린다 (방 id를 돌려준다)
export async function offerRequest(id: string): Promise<string> {
  const r = await api<{ id: string }>(`/requests/${id}/offer`, { body: {} });
  await refreshAll();
  return r.id;
}
