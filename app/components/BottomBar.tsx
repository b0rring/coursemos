import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../lib/theme';

// 화면 아래에 붙는 흰 바 (신청하기, 투어 올리기, 메시지 입력 같은 것)
export default function BottomBar({ children, row }: { children: React.ReactNode; row?: boolean }) {
  const bottom = useSafeAreaInsets().bottom;
  return <View style={[s.bar, row && { flexDirection: 'row', alignItems: 'center', gap: 12 }, { paddingBottom: Math.max(bottom, 12) + 4 }]}>{children}</View>;
}

const s = StyleSheet.create({
  bar: { backgroundColor: C.card, borderTopWidth: 1, borderTopColor: C.line, paddingHorizontal: 20, paddingTop: 12 },
});
