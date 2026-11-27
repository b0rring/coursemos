import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { LANGS, setLang, useLang } from '../lib/lang';
import { C } from '../lib/theme';
import Chip from './Chip';

// 번역해서 볼 언어 고르기
export default function LangPicker() {
  const lang = useLang();
  return (
    <View style={s.box}>
      <View style={s.head}>
        <Ionicons name="language" size={20} color={C.main} />
        <Text style={s.title}>번역해서 볼 언어</Text>
      </View>
      <View style={s.row}>{LANGS.map((l) => <Chip key={l.code} label={l.name} on={lang === l.code} onPress={() => setLang(l.code)} />)}</View>
    </View>
  );
}

const s = StyleSheet.create({
  box: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, gap: 10 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 16, fontWeight: '800', color: C.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
