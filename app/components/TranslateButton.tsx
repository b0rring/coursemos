import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LANGS } from '../lib/lang';
import { C } from '../lib/theme';

// 번역 보기 / 원문 보기 버튼. 실패하면 아래에 안내를 보여 준다.
export default function TranslateButton({ lang, translated, busy, err, onPress }: { lang: string; translated: boolean; busy: boolean; err: string; onPress: () => void }) {
  const name = LANGS.find((l) => l.code === lang)?.name ?? lang;
  return (
    <View style={{ alignSelf: 'flex-start', gap: 4 }}>
      <Pressable style={[s.btn, busy && { opacity: 0.6 }]} disabled={busy} onPress={onPress} hitSlop={6} accessibilityRole="button">
        <Ionicons name="language" size={18} color={C.main} />
        <Text style={s.text}>{busy ? '번역하고 있어요' : translated ? '원문 보기' : `${name}로 번역`}</Text>
      </Pressable>
      {!!err && <Text style={s.err}>{err}</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 36, paddingVertical: 4 },
  text: { fontSize: 14, fontWeight: '800', color: C.main },
  err: { fontSize: 13, color: C.warn, fontWeight: '700' },
});
