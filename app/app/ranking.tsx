import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Chip from '../components/Chip';
import { LEVELS, WAYS, levelOf } from '../lib/badge';
import { usePeople } from '../lib/people';
import { C, PAGE } from '../lib/theme';

const GRADES = ['금 등급', '은 등급', '동 등급'];

// 진행자 랭킹: 금·은·동 등급별 인기도 순위와 산정 기준
export default function Ranking() {
  const router = useRouter();
  const [grade, setGrade] = useState('');
  const people = usePeople()
    .filter((p) => p.tours.length > 0)
    .filter((p) => !grade || levelOf(p.popularity).name === grade);

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '랭킹', headerBackTitle: '뒤로' }} />
      <FlatList
        style={{ backgroundColor: C.bg }}
        data={people}
        keyExtractor={(p) => p.key}
        contentContainerStyle={{ padding: PAGE, gap: 10 }}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 6 }}>
            <Text style={s.intro}>인증된 로컬 가이드. 투어 신청, 후기 평점, 포스트 공감으로 금·은·동 등급을 받아요. 은 등급부터 인증 표시가 붙어요.</Text>
            <View style={s.row}>
              <Chip label="전체" on={!grade} onPress={() => setGrade('')} />
              {GRADES.map((g) => <Chip key={g} label={g} on={grade === g} onPress={() => setGrade(grade === g ? '' : g)} />)}
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={s.empty}>해당하는 진행자가 없어요</Text>}
        ListFooterComponent={
          <View style={s.ways}>
            <Text style={s.wtitle}>인기도는 이렇게 올라가요</Text>
            {WAYS.map((w) => (
              <View key={w.title} style={s.way}>
                <Ionicons name={w.icon} size={22} color={C.main} />
                <View style={{ flex: 1 }}>
                  <Text style={s.wname}>{w.title}</Text>
                  <Text style={s.wtext}>{w.text}</Text>
                </View>
              </View>
            ))}
            <Text style={s.wtext}>등급 기준: {LEVELS.filter((l) => l.min > 0).map((l) => `${l.name} ${l.min}점`).reverse().join(', ')}</Text>
          </View>
        }
        renderItem={({ item: p, index }) => {
          const lv = levelOf(p.popularity);
          return (
            <Pressable style={s.item} onPress={() => router.push({ pathname: '/user/[key]', params: { key: p.key } })} accessibilityRole="button">
              <Text style={[s.rank, index < 3 && { color: C.main }]}>{index + 1}</Text>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.name}>{p.name}</Text>
                <View style={s.line}>
                  {lv.verified && <Ionicons name="shield-checkmark" size={14} color={C.main} />}
                  <Text style={s.meta}>{lv.name}</Text>
                  <Text style={s.meta}>투어 {p.tours.length}개</Text>
                </View>
              </View>
              <View style={s.line}><Ionicons name="flame" size={16} color="#F5A524" /><Text style={s.pop}>{p.popularity}</Text></View>
            </Pressable>
          );
        }}
      />
    </>
  );
}

const s = StyleSheet.create({
  intro: { fontSize: 14, lineHeight: 21, color: C.sub },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  rank: { width: 28, fontSize: 22, fontWeight: '900', color: C.sub, textAlign: 'center' },
  name: { fontSize: 17, fontWeight: '800', color: C.text },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { fontSize: 13, color: C.sub },
  pop: { fontSize: 17, fontWeight: '800', color: C.text },
  empty: { textAlign: 'center', color: C.sub, fontSize: 15, marginTop: 40 },
  ways: { marginTop: 16, gap: 10, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  wtitle: { fontSize: 16, fontWeight: '800', color: C.text },
  way: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  wname: { fontSize: 15, fontWeight: '800', color: C.text },
  wtext: { fontSize: 13, lineHeight: 19, color: C.sub },
});
