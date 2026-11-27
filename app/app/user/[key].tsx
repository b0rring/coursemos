import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import PostCard from '../../components/PostCard';
import TourCard from '../../components/TourCard';
import { levelOf, toNext } from '../../lib/badge';
import { useReviews } from '../../lib/data';
import { usePeople } from '../../lib/people';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

// 다른 사람의 프로필 겸 블로그: 등급과 인기도, 그 사람이 연 투어, 쓴 포스트
export default function User() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const p = usePeople().find((x) => x.key === key);
  const reviews = useReviews();
  if (!p) return <Text style={{ padding: PAGE }}>사람을 찾을 수 없어요</Text>;
  const lv = levelOf(p.popularity);
  const next = toNext(p.popularity);
  const rs = reviews.filter((r) => p.tours.some((t) => t.id === r.tourId));
  const avg = rs.length ? (rs.reduce((a, r) => a + r.rating, 0) / rs.length).toFixed(1) : '-';

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: p.name,
          headerBackTitle: '뒤로',
          headerRight: () => (
            <Pressable onPress={() => reportTarget('user', p.key)} hitSlop={10} accessibilityRole="button" accessibilityLabel="신고">
              <Ionicons name="flag-outline" size={22} color={C.sub} />
            </Pressable>
          ),
        }}
      />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={s.card}>
          <Ionicons name="person-circle" size={64} color={C.sub} />
          <Text style={s.name}>{p.name}</Text>
          <View style={s.badges}>
            <Text style={[s.badge, lv.verified && s.badgeOn]}>{lv.verified ? '인증 ' : ''}{lv.name}</Text>
            {p.tours.some((t) => t.business) && <Text style={[s.badge, s.biz]}>사업자</Text>}
          </View>
          <Text style={s.meta}>인기도 {p.popularity}</Text>
          <Text style={s.meta}>{next === null ? '가장 높은 등급이에요' : `다음 등급까지 ${next}`}</Text>
          <View style={s.stats}>
            <View style={s.stat}><Text style={s.statNum}>{avg}</Text><Text style={s.statLabel}>평점</Text></View>
            <View style={s.stat}><Text style={s.statNum}>{rs.length}</Text><Text style={s.statLabel}>후기</Text></View>
            <View style={s.stat}><Text style={s.statNum}>{p.tours.length}</Text><Text style={s.statLabel}>투어</Text></View>
          </View>
        </View>
        {rs.length > 0 && <Text style={s.h2}>받은 후기</Text>}
        {rs.slice(0, 5).map((r) => (
          <View key={r.id} style={s.review}>
            <Text style={s.rname}>{r.author} <Text style={{ color: '#F5A524' }}>{'★'.repeat(r.rating)}</Text></Text>
            <Text style={s.rtext}>{r.text}</Text>
          </View>
        ))}
        <Text style={s.h2}>연 투어 {p.tours.length}</Text>
        <View style={{ paddingHorizontal: PAGE, gap: 12 }}>{p.tours.map((t) => <TourCard key={t.id} t={t} />)}</View>
        <Text style={s.h2}>블로그 포스트 {p.posts.length}</Text>
        {p.posts.map((x) => <PostCard key={x.id} p={x} />)}
        {!p.posts.length && <Text style={[s.meta, { paddingHorizontal: PAGE }]}>아직 쓴 포스트가 없어요</Text>}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  card: { alignItems: 'center', gap: 6, padding: PAGE, backgroundColor: C.card },
  name: { fontSize: 24, fontWeight: '900', color: C.text },
  badges: { flexDirection: 'row', gap: 8 },
  badge: { fontSize: 14, fontWeight: '800', color: C.sub, backgroundColor: C.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  badgeOn: { color: C.main, backgroundColor: C.mainSoft },
  biz: { color: C.biz, backgroundColor: C.bizSoft },
  stats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 10 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statNum: { fontSize: 20, fontWeight: '900', color: C.text },
  statLabel: { fontSize: 12, color: C.sub },
  review: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 12, gap: 2, marginHorizontal: PAGE, marginBottom: 8 },
  rname: { fontSize: 15, fontWeight: '800', color: C.text },
  rtext: { fontSize: 15, lineHeight: 22, color: C.text },
  meta: { fontSize: 15, color: C.sub },
  h2: { fontSize: 18, fontWeight: '800', color: C.text, padding: PAGE, paddingBottom: 8 },
});
