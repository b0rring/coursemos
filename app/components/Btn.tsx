import { Pressable, StyleSheet, Text } from 'react-native';
import { C } from '../lib/theme';

// 큰 둥근 사각 버튼: 기본은 보라 채움, tone="line"은 보라 테두리, "plain"은 흰 바탕
export default function Btn({ label, onPress, tone = 'main', disabled, icon, style }: { label: string; onPress: () => void; tone?: 'main' | 'line' | 'plain'; disabled?: boolean; icon?: React.ReactNode; style?: object }) {
  return (
    <Pressable
      style={({ pressed }) => [s.btn, tone === 'main' && { backgroundColor: C.main }, tone === 'line' && s.line, tone === 'plain' && s.plain, (disabled || pressed) && { opacity: disabled ? 0.5 : 0.85 }, style]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
    >
      {icon}
      <Text style={[s.text, tone === 'main' ? { color: '#fff' } : { color: tone === 'line' ? C.mainDeep : C.text }]}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 54, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  line: { minHeight: 48, borderWidth: 1.5, borderColor: C.chip, backgroundColor: C.card },
  plain: { borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  text: { fontSize: 16, fontWeight: '800' },
});
