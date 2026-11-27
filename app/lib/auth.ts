import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { api, loadToken, setToken, uploadPhoto, ApiError } from './net';
import { clearPrivate, connect, disconnect, refreshAll } from './sync';
import type { User } from './types';

export type { User } from './types';
type State = { ready: boolean; user: User | null };

const USER_KEY = 'coursemos.user.v1';
let st: State = { ready: false, user: null };
const subs = new Set<() => void>();
const set = (n: State) => {
  st = n;
  subs.forEach((f) => f());
};

// 앱을 켜면 저장해 둔 로그인(토큰)으로 이어서 들어가고, 서버에서 내 정보와 목록을 받아 온다.
(async () => {
  const token = await loadToken();
  let user: User | null = null;
  if (token) {
    try {
      user = (await api<{ user: User }>('/me')).user;
      AsyncStorage.setItem(USER_KEY, JSON.stringify(user)).catch(() => {});
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setToken('');
      else user = JSON.parse((await AsyncStorage.getItem(USER_KEY).catch(() => null)) ?? 'null'); // 서버가 안 닿으면 저장해 둔 정보로
    }
  }
  set({ ready: true, user });
  await refreshAll();
  if (user) connect();
})();

const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));
export const useAuth = () => useSyncExternalStore(sub, () => st);

export type SignupInput = { email: string; name: string; pw: string };

// 가입 입력 검사. 문제가 있으면 안내 글을, 없으면 빈 글을 돌려준다.
export function checkSignup(i: SignupInput): string {
  if (!i.name.trim()) return '이름을 적어 주세요';
  if (!/^\S+@\S+\.\S+$/.test(i.email.trim())) return '이메일 주소를 확인해 주세요';
  if (i.pw.length < 4) return '비밀번호는 4자 이상이어야 해요';
  return '';
}

async function enter(path: string, body: unknown): Promise<string> {
  try {
    const r = await api<{ token: string; user: User }>(path, { body });
    setToken(r.token);
    AsyncStorage.setItem(USER_KEY, JSON.stringify(r.user)).catch(() => {});
    set({ ready: true, user: r.user });
    await refreshAll();
    connect();
    return '';
  } catch (e) {
    return e instanceof Error ? e.message : '처리하지 못했어요';
  }
}

export const signup = (i: SignupInput) => enter('/auth/signup', { name: i.name.trim(), email: i.email.trim(), pw: i.pw });
export const login = (email: string, pw: string) => enter('/auth/login', { email: email.trim(), pw });

// 프로필 사진과 소개글을 저장한다. 새로 고른 사진(폰 안 주소)이면 먼저 올린다.
export async function saveProfile(bio: string, avatar: string) {
  const url = avatar ? await uploadPhoto(avatar) : '';
  const r = await api<{ user: User }>('/me/profile', { body: { bio, avatar: url } });
  AsyncStorage.setItem(USER_KEY, JSON.stringify(r.user)).catch(() => {});
  set({ ready: true, user: r.user });
  await refreshAll();
}

export function logout() {
  setToken('');
  AsyncStorage.removeItem(USER_KEY).catch(() => {});
  disconnect();
  clearPrivate();
  set({ ready: true, user: null });
  refreshAll();
}
