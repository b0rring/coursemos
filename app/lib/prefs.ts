import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// 앱 설정 스위치. 푸시 알림은 알림 기능이 생기면 이 값을 따른다.
export type Prefs = { push: boolean; quietNight: boolean };
const KEY = 'coursemos.prefs.v1';
let prefs: Prefs = { push: true, quietNight: false };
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
