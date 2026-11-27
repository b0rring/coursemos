import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// 번역해서 볼 언어. 화면 글자는 한국어 그대로고, 글과 투어를 이 언어로 번역해 볼 때만 쓴다.
export const LANGS = [
  { code: 'en', name: 'English' },
  { code: 'ja', name: '日本語' },
  { code: 'zh', name: '中文' },
  { code: 'ko', name: '한국어' },
] as const;
export type LangCode = (typeof LANGS)[number]['code'];

const KEY = 'coursemos.lang.v1';
let lang: LangCode = 'en';
const subs = new Set<() => void>();
AsyncStorage.getItem(KEY)
  .then((v) => {
    if (LANGS.some((l) => l.code === v)) (lang = v as LangCode), subs.forEach((f) => f());
  })
  .catch(() => {});
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export const useLang = () => useSyncExternalStore(sub, () => lang);
export function setLang(l: LangCode) {
  lang = l;
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, l).catch(() => {});
}
