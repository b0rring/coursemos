import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export type TourType = 'tour' | 'consult'; // 투어, 여행 계획 컨설팅
export type Stop = { name: string; lat: number; lng: number }; // 코스의 한 장소
export type Tour = {
  id: string;
  type: TourType;
  title: string;
  region: string;
  price: number; // 1인, 원
  days: string; // 예: 당일, 1박 2일, 온라인 30분
  capacity: number;
  plan: string;
  host: string;
  hostEmail?: string; // 등록한 사람 (샘플 투어는 없음)
  business: boolean; // 사업자 마크 (사업자는 등록 필수)
  popularity: number; // 인기도 (신청과 후기로 오른다)
  hue: number; // 사진이 없을 때 바탕색
  photos: string[];
  stops: Stop[]; // 지도에 찍은 코스, 순서대로
  weekdays: number[]; // 진행하는 요일 (0=일 ... 6=토)
};
export type AppStatus = '대기' | '확정';
export type Application = { id: string; tourId: string; people: number; at: number; status: AppStatus; email: string; name: string };
export type Review = { id: string; tourId: string; email: string; author: string; rating: number; text: string; at: number };

const seed: Tour[] = [
  { id: 't1', type: 'tour', title: '현지인과 걷는 전주 한옥마을 골목', region: '전주', price: 25000, days: '당일', capacity: 6, plan: '10:00 남부시장 집결\n11:00 골목 산책과 사진\n12:30 현지 맛집 점심(각자 부담)\n14:00 해산', host: '하늘이네', business: false, popularity: 482, hue: 210, photos: [], weekdays: [0, 6], stops: [{ name: '남부시장', lat: 35.8140, lng: 127.1480 }, { name: '한옥마을 골목', lat: 35.8148, lng: 127.1520 }, { name: '점심 맛집', lat: 35.8156, lng: 127.1537 }] },
  { id: 't2', type: 'tour', title: '제주 동쪽 해안도로 드라이브 투어', region: '제주', price: 68000, days: '당일', capacity: 4, plan: '09:00 숙소 픽업\n10:00 성산일출봉 앞 카페\n13:00 해녀 식당 점심\n16:00 숙소 도착', host: '바람길 여행사', business: true, popularity: 1320, hue: 170, photos: [], weekdays: [0, 1, 2, 3, 4, 5, 6], stops: [{ name: '성산일출봉 앞 카페', lat: 33.4584, lng: 126.9425 }, { name: '해녀 식당', lat: 33.4637, lng: 126.9306 }] },
  { id: 't3', type: 'tour', title: '부산 영도 숨은 카페와 노을 산책', region: '부산', price: 19000, days: '당일', capacity: 8, plan: '15:00 흰여울문화마을\n16:30 카페 투어\n18:00 노을 보며 산책', host: '민수', business: false, popularity: 215, hue: 20, photos: [], weekdays: [0, 5, 6], stops: [] },
  { id: 't4', type: 'tour', title: '강릉 1박 2일 바다와 커피', region: '강릉', price: 98000, days: '1박 2일', capacity: 5, plan: '1일차 안목해변 커피, 순두부 점심, 숙소 체크인\n2일차 일출, 해변 산책, 해산', host: '파도소리', business: true, popularity: 760, hue: 190, photos: [], weekdays: [5, 6], stops: [] },
  { id: 't5', type: 'consult', title: '부산 3박 4일 여행 계획 컨설팅', region: '부산', price: 15000, days: '온라인 30분', capacity: 1, plan: '일정과 예산을 알려 주시면 30분 동안 화상으로 동선과 맛집을 같이 짜 드려요.', host: '민수', business: false, popularity: 90, hue: 300, photos: [], weekdays: [0, 1, 2, 3, 4, 5, 6], stops: [] },
];

const KEY = 'coursemos.data.v4';
let tours = seed;
let apps: Application[] = [];
let reviews: Review[] = [];
const subs = new Set<() => void>();
const emit = () => {
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, JSON.stringify({ tours, apps, reviews })).catch(() => {});
};
AsyncStorage.getItem(KEY)
  .then((raw) => {
    const d = raw ? JSON.parse(raw) : null;
    if (d?.tours) (tours = d.tours), (apps = d.apps ?? []), (reviews = d.reviews ?? []), subs.forEach((f) => f());
  })
  .catch(() => {});
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export const useTours = () => useSyncExternalStore(sub, () => tours);
export const useApps = () => useSyncExternalStore(sub, () => apps);
export const useReviews = () => useSyncExternalStore(sub, () => reviews);

export function addTour(t: Omit<Tour, 'id' | 'popularity' | 'hue'>): string {
  const id = 't' + Date.now();
  tours = [{ ...t, id, popularity: 0, hue: Math.floor(Math.random() * 360) }, ...tours];
  emit();
  return id;
}

// 신청은 대기로 들어가고, 진행자가 확정해야 확정이 된다
export function applyTour(tourId: string, people: number, email: string, name: string) {
  apps = [{ id: 'a' + Date.now(), tourId, people, at: Date.now(), status: '대기', email, name }, ...apps];
  tours = tours.map((t) => (t.id === tourId ? { ...t, popularity: t.popularity + 1 } : t));
  emit();
}

export function confirmApp(id: string) {
  apps = apps.map((a) => (a.id === id ? { ...a, status: '확정' } : a));
  emit();
}

// 후기는 확정된 신청이 있는 사람만 쓰고, 별점만큼 투어의 인기도가 오른다
export function addReview(r: Omit<Review, 'id' | 'at'>) {
  if (reviews.some((x) => x.tourId === r.tourId && x.email === r.email)) return;
  reviews = [{ ...r, id: 'v' + Date.now(), at: Date.now() }, ...reviews];
  tours = tours.map((t) => (t.id === r.tourId ? { ...t, popularity: t.popularity + r.rating } : t));
  emit();
}

export const won = (n: number) => n.toLocaleString('ko-KR') + '원';
