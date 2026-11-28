import { api, uploadPhoto } from './net';
import { useStore } from './state';
import { refreshAll } from './sync';
import type { Tour } from './types';

export type { AppStatus, Application, Review, Stop, Tour } from './types';

export const useTours = () => useStore('tours');
export const useApps = () => useStore('apps');
export const useReviews = () => useStore('reviews');

export type NewTour = Omit<Tour, 'id' | 'popularity' | 'hue' | 'host' | 'hostId' | 'closed' | 'favs'>;

// 폰 안의 사진을 먼저 서버에 올리고, 그 주소로 투어를 만든다
export async function addTour(t: NewTour): Promise<string> {
  const photos = await Promise.all(t.photos.map(uploadPhoto));
  const r = await api<{ id: string }>('/tours', { body: { ...t, photos } });
  await refreshAll();
  return r.id;
}

export async function updateTour(id: string, t: NewTour) {
  const photos = await Promise.all(t.photos.map(uploadPhoto));
  await api(`/tours/${id}`, { method: 'PUT', body: { ...t, photos } });
  await refreshAll();
}

export async function deleteTour(id: string) {
  await api(`/tours/${id}`, { method: 'DELETE' });
  await refreshAll();
}

// 가짜 결제를 마친 뒤 신청한다 (결제 화면에서 부른다)
export async function applyTour(tourId: string, people: number, method = '카드') {
  await api(`/tours/${tourId}/apply`, { body: { people, method } });
  await refreshAll();
}

export async function cancelApp(id: string) {
  await api(`/apps/${id}/cancel`, { body: {} });
  await refreshAll();
}

export const useFavs = () => useStore('myFavs');
export async function toggleFav(tourId: string) {
  await api(`/tours/${tourId}/fav`, { body: {} });
  await refreshAll();
}

export async function confirmApp(id: string) {
  await api(`/apps/${id}/confirm`, { body: {} });
  await refreshAll();
}

export async function addReview(r: { tourId: string; rating: number; text: string }) {
  await api(`/tours/${r.tourId}/reviews`, { body: { rating: r.rating, text: r.text } });
  await refreshAll();
}

// 투어 날짜와 시간을 "12월 5일 토 10:00"처럼 보여 준다. 예전 투어는 날짜가 없다.
export function when(t: { date: string; time: string }): string {
  if (!t.date) return '';
  const d = new Date(t.date + 'T00:00:00');
  return `${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]} ${t.time}`;
}

export const won = (n: number) => n.toLocaleString('ko-KR') + '원';
