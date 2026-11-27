import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type Tour = {
  id: string;
  title: string;
  region: string;
  price: number; // 1인, 원
  days: string; // 예: 당일, 1박 2일
  capacity: number;
  plan: string;
  host: string;
  business: boolean; // 사업자 마크 (사업자는 등록 필수)
  popularity: number; // 인기도
  hue: number; // 사진이 없을 때 바탕색
  photo?: string; // 사진 주소
  hostEmail?: string; // 등록한 사람 (샘플 투어는 없음)
};
export type Application = { tourId: string; people: number; at: number };

const seed: Tour[] = [
  { id: 't1', title: '현지인과 걷는 전주 한옥마을 골목', region: '전주', price: 25000, days: '당일', capacity: 6, plan: '10:00 남부시장 집결\n11:00 골목 산책과 사진\n12:30 현지 맛집 점심(각자 부담)\n14:00 해산', host: '하늘이네', business: false, popularity: 482, hue: 210 },
  { id: 't2', title: '제주 동쪽 해안도로 드라이브 투어', region: '제주', price: 68000, days: '당일', capacity: 4, plan: '09:00 숙소 픽업\n10:00 성산일출봉 앞 카페\n13:00 해녀 식당 점심\n16:00 숙소 도착', host: '바람길 여행사', business: true, popularity: 1320, hue: 170 },
  { id: 't3', title: '부산 영도 숨은 카페와 노을 산책', region: '부산', price: 19000, days: '당일', capacity: 8, plan: '15:00 흰여울문화마을\n16:30 카페 투어\n18:00 노을 보며 산책', host: '민수', business: false, popularity: 215, hue: 20 },
  { id: 't4', title: '강릉 1박 2일 바다와 커피', region: '강릉', price: 98000, days: '1박 2일', capacity: 5, plan: '1일차 안목해변 커피, 순두부 점심, 숙소 체크인\n2일차 일출, 해변 산책, 해산', host: '파도소리', business: true, popularity: 760, hue: 190 },
];

let tours = seed;
let apps: Application[] = [];
const subs = new Set<() => void>();
const KEY = 'localtour.data.v1';
const emit = () => {
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, JSON.stringify({ tours, apps })).catch(() => {});
};
// 저장해 둔 투어와 신청을 불러온다 (샘플 투어의 인기도 변화도 함께)
AsyncStorage.getItem(KEY)
  .then((raw) => {
    const d = raw ? JSON.parse(raw) : null;
    if (d?.tours) (tours = d.tours), (apps = d.apps ?? []), subs.forEach((f) => f());
  })
  .catch(() => {});
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export const useTours = () => useSyncExternalStore(sub, () => tours);
export const useApps = () => useSyncExternalStore(sub, () => apps);

export function addTour(t: Omit<Tour, 'id' | 'popularity' | 'hue'>): string {
  const id = 't' + Date.now();
  tours = [{ ...t, id, popularity: 0, hue: Math.floor(Math.random() * 360) }, ...tours];
  emit();
  return id;
}

export function applyTour(tourId: string, people: number) {
  apps = [{ tourId, people, at: Date.now() }, ...apps];
  tours = tours.map((t) => (t.id === tourId ? { ...t, popularity: t.popularity + 1 } : t));
  emit();
}

export const won = (n: number) => n.toLocaleString('ko-KR') + '원';
