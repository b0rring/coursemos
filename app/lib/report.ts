import { Alert } from 'react-native';
import { api } from './net';

// 신고 사유를 고르게 하고 서버에 접수한다 (운영자가 확인한다)
export type ReportKind = 'tour' | 'post' | 'user' | 'chat';
const REASONS = ['결제나 계좌 이체를 요구해요', '부적절하거나 불쾌한 내용이에요', '개인정보가 드러나요', '사기가 의심돼요'];

export function reportTarget(kind: ReportKind, id: string) {
  Alert.alert('신고하기', '어떤 문제인가요?', [
    ...REASONS.map((reason) => ({
      text: reason,
      onPress: () =>
        api('/reports', { body: { kind, target: id, reason } })
          .then(() => Alert.alert('신고가 접수됐어요', '확인한 뒤 조치할게요.'))
          .catch((e) => Alert.alert('신고하지 못했어요', e instanceof Error ? e.message : '로그인했는지 확인해 주세요')),
    })),
    { text: '취소', style: 'cancel' as const },
  ]);
}
