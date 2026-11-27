import { Pressable, StyleSheet, Text } from 'react-native';
import { C } from '../lib/theme';

// 필터 칩: 눌러서 켜고 끈다
export default function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  return (
    <Pressable style={[s.chip, on && s.on]} onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!on }}>
      <Text style={[s.text, on && s.textOn]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  chip: { minHeight: 40, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, justifyContent: 'center' },
  on: { backgroundColor: C.main, borderColor: C.main },
  text: { fontSize: 15, fontWeight: '700', color: C.text },
  textOn: { color: '#fff' },
});
