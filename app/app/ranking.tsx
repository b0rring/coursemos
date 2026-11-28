import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Pressable, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import Chip from '../components/Chip';
import CosmosBadge, { Cosmos } from '../components/CosmosBadge';
import Header from '../components/Header';
import { LEVELS, WAYS, levelOf } from '../lib/badge';
import { go } from '../lib/nav';
import { usePeople } from '../lib/people';
import { C, PAGE } from '../lib/theme';

// 진행자 랭킹: 인기도 순위. 코스모스 꽃잎이 1장에서 8장까지 피어요
export default function Ranking() {
  const router = useRouter();
  const [verified, setVerified] = useState(false);
  const people = usePeople()
    .filter((p) => p.tours.length > 0)
    .filter((p) => !verified || levelOf(p.popularity).verified);
  const levels = [...LEVELS].reverse();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="진행자 랭킹" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <View style={s.card}>
          <Text style={s.h2}>코스모스는 꽃잎이 8장이에요</Text>
          <Text style={s.p}>인기도가 쌓이면 꽃잎이 한 장씩 피고 색이 바뀌어요. 5장부터 인증 진행자예요.</Text>
          <View style={s.levels}>
            {levels.map((l) => (
              <View key={l.petals} style={s.level}>
                <Cosmos petals={l.petals} color={l.color} size={36} />
                <Text style={s.points}>{l.min}점</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={s.filters}>
          <Chip tone="dark" label="전체" on={!verified} onPress={() => setVerified(false)} />
          <Chip tone="dark" label="인증 진행자만" on={verified} onPress={() => setVerified(true)} />
        </View>

        <View style={s.list}>
          {people.map((p, i) => (
            <Pressable key={p.key} style={[s.row, i > 0 && s.line]} onPress={() => go(router, { pathname: '/user/[key]', params: { key: p.key } })} accessibilityRole="button">
              <Text style={[s.no, i < 3 && { color: C.main }]}>{i + 1}</Text>
              <Avatar uri={p.avatar} name={p.name} size={40} />
              <View style={{ flex: 1 }}>
                <View style={s.nameRow}>
                  <Text style={s.name} numberOfLines={1}>{p.name}</Text>
                  <CosmosBadge popularity={p.popularity} size={18} />
                </View>
                <Text style={s.sub}>{[p.tours[0]?.region, p.tours.some((t) => t.business) ? '사업자' : '', `투어 ${p.tours.length}개`].filter(Boolean).join(', ')}</Text>
              </View>
              <Text style={s.pop}>{p.popularity.toLocaleString('ko-KR')}</Text>
            </Pressable>
          ))}
          {!people.length && <Text style={s.empty}>해당하는 진행자가 없어요</Text>}
        </View>

        <View style={s.ways}>
          <Text style={s.wtitle}>인기도는 이렇게 올라가요</Text>
          {WAYS.map((w) => (
            <View key={w.title} style={{ gap: 2 }}>
              <Text style={s.wname}>{w.title}</Text>
              <Text style={s.wtext}>{w.text}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: PAGE, marginTop: 16, backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 18 },
  h2: { fontSize: 18, fontWeight: '900', color: C.text },
  p: { fontSize: 14, lineHeight: 22, color: C.body, marginTop: 6, marginBottom: 16 },
  levels: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 },
  level: { width: '25%', alignItems: 'center', gap: 4 },
  points: { fontSize: 12, fontWeight: '700', color: C.sub },
  filters: { flexDirection: 'row', gap: 6, paddingHorizontal: PAGE, paddingTop: 18, paddingBottom: 10 },
  list: { marginHorizontal: PAGE, backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, paddingVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  line: { borderTopWidth: 1, borderTopColor: C.rule },
  no: { width: 20, fontSize: 16, fontWeight: '900', color: C.sub },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { fontSize: 15, fontWeight: '800', color: C.text, flexShrink: 1 },
  sub: { fontSize: 13, color: C.sub },
  pop: { fontSize: 15, fontWeight: '900', color: C.text },
  empty: { textAlign: 'center', color: C.sub, fontSize: 15, paddingVertical: 24 },
  ways: { marginHorizontal: PAGE, marginTop: 18, padding: 16, paddingHorizontal: 18, backgroundColor: C.mainSoft, borderRadius: 20, gap: 12 },
  wtitle: { fontSize: 16, fontWeight: '900', color: C.text },
  wname: { fontSize: 14, fontWeight: '900', color: '#2E2448' },
  wtext: { fontSize: 14, lineHeight: 21, color: '#2E2448' },
});
