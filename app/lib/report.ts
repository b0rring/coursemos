import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert } from 'react-native';

// 신고는 지금은 폰 안에만 쌓인다. 서버가 생기면 운영자에게 보내도록 바꾼다.
export type Report = { kind: 'tour' | 'post' | 'user' | 'chat'; id: string; reason: string; at: number };
const KEY = 'coursemos.reports.v1';
const REASONS = ['결제나 계좌 이체를 요구해요', '부적절하거나 불쾌한 내용이에요', '개인정보가 드러나요', '사기가 의심돼요'];

async function save(r: Report) {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const list: Report[] = raw ? JSON.parse(raw) : [];
    await AsyncStorage.setItem(KEY, JSON.stringify([r, ...list].slice(0, 200)));
  } catch {}
}

// 신고 사유를 고르게 하고 접수한다
export function reportTarget(kind: Report['kind'], id: string) {
  Alert.alert('신고하기', '어떤 문제인가요?', [
    ...REASONS.map((reason) => ({
      text: reason,
      onPress: () => save({ kind, id, reason, at: Date.now() }).then(() => Alert.alert('신고가 접수됐어요', '확인한 뒤 조치할게요.')),
    })),
    { text: '취소', style: 'cancel' as const },
  ]);
}
