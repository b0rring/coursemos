import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

export const KINDS = ['여행 이야기', '팁', '상담'] as const;
export type Kind = (typeof KINDS)[number];
export type Comment = { id: string; author: string; text: string; at: number };
export type Post = {
  id: string;
  title: string;
  kind: Kind;
  body: string;
  photos: string[]; // 사진들 (없으면 색 바탕)
  hue: number;
  author: string;
  authorEmail?: string; // 샘플 글은 없음
  at: number;
  likedBy: string[]; // 공감한 사람의 이메일. 글 쓴 사람의 인기도가 된다
  comments: Comment[];
};

const D = 86400000;
const seed: Post[] = [
  { id: 'p1', title: '전주 한옥마을, 사람 없는 시간대', kind: '팁', body: '주말 오전 9시 전에 가면 골목이 한적해요. 남부시장에서 아침을 먹고 올라가는 코스를 제일 좋아해요.', photos: [], hue: 210, author: '하늘이네', at: Date.now() - 2 * D, likedBy: [], comments: [] },
  { id: 'p2', title: '제주 1박 2일 일정 짜는 법', kind: '팁', body: '동쪽과 서쪽을 한 번에 보려 하지 마세요. 하루에 한쪽만 돌면 훨씬 여유로워요.', photos: [], hue: 170, author: '바람길 여행사', at: Date.now() - 5 * D, likedBy: [], comments: [{ id: 'c1', author: '민수', text: '이 팁 덕분에 덜 지쳤어요', at: Date.now() - 4 * D }] },
  { id: 'p3', title: '부산 여행 계획 상담해 드려요', kind: '상담', body: '부산 3박 4일 일정 고민 중이면 댓글 남겨 주세요. 아는 만큼 도울게요.', photos: [], hue: 20, author: '민수', at: Date.now() - 7 * D, likedBy: [], comments: [] },
];

const KEY = 'localtour.posts.v4';
let posts = seed;
const subs = new Set<() => void>();
const emit = () => {
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, JSON.stringify(posts)).catch(() => {});
};
AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) (posts = JSON.parse(raw)), subs.forEach((f) => f());
  })
  .catch(() => {});
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export const usePosts = () => useSyncExternalStore(sub, () => posts);

export function addPost(p: { title: string; kind: Kind; body: string; photos: string[]; author: string; authorEmail: string }): string {
  const id = 'p' + Date.now();
  posts = [{ ...p, id, hue: Math.floor(Math.random() * 360), at: Date.now(), likedBy: [], comments: [] }, ...posts];
  emit();
  return id;
}

export function toggleLike(id: string, email: string) {
  posts = posts.map((p) => (p.id === id ? { ...p, likedBy: p.likedBy.includes(email) ? p.likedBy.filter((e) => e !== email) : [...p.likedBy, email] } : p));
  emit();
}

export function addComment(id: string, author: string, text: string) {
  posts = posts.map((p) => (p.id === id ? { ...p, comments: [...p.comments, { id: 'c' + Date.now(), author, text, at: Date.now() }] } : p));
  emit();
}

export const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`;
};
