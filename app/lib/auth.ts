import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { useSyncExternalStore } from 'react';

// 데모용 로컬 계정. 실제 서비스에서는 서버와 본인인증(휴대폰/신분증) 서비스로 바꾼다.
export type User = { email: string; name: string; phone: string; birth: string; hash: string; joined: number };
type State = { ready: boolean; users: User[]; me: string | null }; // me = 로그인한 이메일

const KEY = 'localtour.auth.v1';
let st: State = { ready: false, users: [], me: null };
const subs = new Set<() => void>();
const set = (n: State) => {
  st = n;
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, JSON.stringify({ users: n.users, me: n.me })).catch(() => {});
};

AsyncStorage.getItem(KEY)
  .then((raw) => {
    const d = raw ? JSON.parse(raw) : {};
    st = { ready: true, users: d.users ?? [], me: d.me ?? null };
  })
  .catch(() => (st = { ...st, ready: true }))
  .finally(() => subs.forEach((f) => f()));

const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));
const hashPw = (email: string, pw: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, email.toLowerCase() + ':' + pw);

export const useAuth = () => {
  const s = useSyncExternalStore(sub, () => st);
  return { ready: s.ready, user: s.users.find((u) => u.email === s.me) ?? null };
};

export type SignupInput = { email: string; name: string; phone: string; birth: string; pw: string };

// 가입 입력 검사. 문제가 있으면 안내 글을, 없으면 빈 글을 돌려준다.
export function checkSignup(i: SignupInput, agreed: boolean): string {
  if (i.name.trim().length < 2) return '이름을 정확히 적어 주세요';
  if (!/^\S+@\S+\.\S+$/.test(i.email.trim())) return '이메일 주소를 확인해 주세요';
  if (!/^01\d{8,9}$/.test(i.phone.replace(/-/g, ''))) return '휴대폰 번호를 확인해 주세요 (예: 010-1234-5678)';
  const b = i.birth.replace(/\D/g, '');
  const y = Number(b.slice(0, 4));
  if (b.length !== 8 || y < 1900 || y > new Date().getFullYear() - 14) return '생년월일 8자리를 적어 주세요 (만 14세 이상)';
  if (i.pw.length < 8 || !/\d/.test(i.pw) || !/[A-Za-z가-힣]/.test(i.pw)) return '비밀번호는 글자와 숫자를 섞어 8자 이상이어야 해요';
  if (!agreed) return '이용 약관과 개인정보 수집에 동의해 주세요';
  return '';
}

export async function signup(i: SignupInput): Promise<string> {
  const email = i.email.trim().toLowerCase();
  if (st.users.some((u) => u.email === email)) return '이미 가입된 이메일이에요';
  const u: User = { email, name: i.name.trim(), phone: i.phone.replace(/-/g, ''), birth: i.birth.replace(/\D/g, ''), hash: await hashPw(email, i.pw), joined: Date.now() };
  set({ ...st, users: [...st.users, u], me: email });
  return '';
}

export async function login(email: string, pw: string): Promise<string> {
  const e = email.trim().toLowerCase();
  const u = st.users.find((x) => x.email === e);
  if (!u || u.hash !== (await hashPw(e, pw))) return '이메일이나 비밀번호가 맞지 않아요';
  set({ ...st, me: e });
  return '';
}

export const logout = () => set({ ...st, me: null });
