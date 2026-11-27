import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTours } from '../lib/data';
import { C, PAGE } from '../lib/theme';

// 지역 모아보기: 지역마다 투어와 진행자 수를 보여 주고, 누르면 그 지역 투어만 투어 탭에서 보여 준다
export default function Regions() {
  const router = useRouter();
  const tours = useTours();
  const regions = [...new Set(tours.map((t) => t.region))]
    .map((r) => {
      const list = tours.filter((t) => t.region === r);
      return { region: r, tours: list.length, hosts: new Set(list.map((t) => t.hostEmail ?? t.host)).size, hue: list[0].hue };
    })
    .sort((a, b) => b.tours - a.tours);

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '지역 지도', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 12 }}>
        <Text style={s.sub}>지역을 누르면 그 지역 투어만 모아 보여드려요. {regions.length}개 지역</Text>
        <View style={s.grid}>
          {regions.map((r) => (
            <Pressable key={r.region} style={[s.card, { backgroundColor: `hsl(${r.hue},45%,82%)` }]} onPress={() => router.push({ pathname: '/tours', params: { region: r.region } })} accessibilityRole="button">
              <Text style={s.name}>{r.region}</Text>
              <Text style={s.meta}>투어 {r.tours}</Text>
              <Text style={s.meta}>가이드 {r.hosts}명</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  sub: { fontSize: 14, color: C.sub },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { width: '47%', minHeight: 120, borderRadius: 16, padding: 14, justifyContent: 'flex-end', gap: 2 },
  name: { fontSize: 22, fontWeight: '900', color: C.text },
  meta: { fontSize: 14, fontWeight: '700', color: C.text },
});
