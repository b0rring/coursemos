import { Pressable, StyleSheet, Text } from 'react-native';
import { C } from '../lib/theme';

// 칩: 눌러서 켜고 끈다. tone="dark"는 목록 위 필터(검정), 기본은 필터 패널(보라)
export default function Chip({ label, on, onPress, tone = 'main' }: { label: string; on?: boolean; onPress: () => void; tone?: 'main' | 'dark' }) {
  const bg = tone === 'dark' ? C.ink : C.main;
  return (
    <Pressable style={[s.chip, on && { backgroundColor: bg, borderColor: bg }]} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}>
      <Text style={[s.text, on && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: { height: 40, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: C.card, paddingHorizontal: 14, justifyContent: 'center' },
  text: { fontSize: 14, fontWeight: '800', color: C.body },
});
