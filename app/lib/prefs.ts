import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// 앱 설정 스위치. push는 앱 안에 새 알림을 띄울지 정한다.
export type Prefs = { push: boolean; shareLast: boolean }; // shareLast: 마지막 위치를 서버에 하나만 남길지
const KEY = 'coursemos.prefs.v1';
let prefs: Prefs = { push: true, shareLast: false };
const subs = new Set<() => void>();
AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (raw) (prefs = { ...prefs, ...JSON.parse(raw) }), subs.forEach((f) => f());
  })
  .catch(() => {});
const sub = (f: () => void) => (subs.add(f), () => void subs.delete(f));

export const usePrefs = () => useSyncExternalStore(sub, () => prefs);
export function setPref<K extends keyof Prefs>(k: K, v: Prefs[K]) {
  prefs = { ...prefs, [k]: v };
  subs.forEach((f) => f());
  AsyncStorage.setItem(KEY, JSON.stringify(prefs)).catch(() => {});
}
