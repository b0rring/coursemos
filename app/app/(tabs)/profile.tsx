import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import TourCard from '../../components/TourCard';
import { logout, useAuth } from '../../lib/auth';
import { levelOf, toNext } from '../../lib/badge';
import { useApps, useTours } from '../../lib/data';
import { usePosts } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

// 프로필 탭 = 내 프로필 (인기도, 등급, 내가 연 투어, 신청한 투어) + 로그아웃
export default function Profile() {
  const top = useSafeAreaInsets().top;
  const { user } = useAuth();
  const router = useRouter();
  const tours = useTours();
  const apps = useApps();
  const posts = usePosts();
  if (!user)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: PAGE, paddingTop: top + 16, gap: 14 }}>
        <Text style={s.name}>프로필</Text>
        <View style={s.card}>
          <Text style={s.h2}>로그인하면 투어를 등록하고 신청할 수 있어요</Text>
          <Pressable style={s.go} onPress={() => router.push('/login')} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
          <Pressable style={s.out} onPress={() => router.push('/signup')} accessibilityRole="button"><Text style={[s.outText, { color: C.main }]}>가입하기</Text></Pressable>
        </View>
      </View>
    );
  const mine = tours.filter((t) => t.hostEmail === user.email);
  const myPosts = posts.filter((p) => p.authorEmail === user.email);
  // 인기도 = 내 투어의 인기도 + 내 포스트가 받은 공감 (블로그로도 인기도가 오른다)
  const pop = mine.reduce((a, t) => a + t.popularity, 0) + myPosts.reduce((a, p) => a + p.likedBy.length, 0);
  const lv = levelOf(pop);
  const next = toNext(pop);
  const applied = apps.map((a) => tours.find((t) => t.id === a.tourId)).filter((t) => !!t);

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, paddingTop: top + 16, gap: 14 }}>
      <View style={s.card}>
        <Text style={s.name}>{user.name}</Text>
        <View style={s.badges}>
          <Text style={[s.badge, lv.verified && s.badgeOn]}>{lv.verified ? '인증 ' : ''}{lv.name}</Text>
          {mine.some((t) => t.business) && <Text style={[s.badge, s.biz]}>사업자</Text>}
        </View>
        <Text style={s.meta}>인기도 {pop}</Text>
        <Text style={s.meta}>{next === null ? '가장 높은 등급이에요' : `다음 등급까지 ${next}`}</Text>
      </View>

      <Text style={s.h2}>내가 연 투어 ({mine.length})</Text>
      {mine.length ? mine.map((t) => <TourCard key={t.id} t={t} />) : <Text style={s.meta}>투어 탭에서 첫 투어를 등록해 보세요</Text>}

      <Text style={s.h2}>내가 쓴 포스트 ({myPosts.length})</Text>
      {myPosts.length ? myPosts.map((p) => <Text key={p.id} style={s.meta}>{p.title}, 공감 {p.likedBy.length}</Text>) : <Text style={s.meta}>포스트를 쓰면 인기도가 올라요</Text>}

      <Text style={s.h2}>신청한 투어 ({applied.length})</Text>
      {applied.length ? applied.map((t) => t && <TourCard key={t.id} t={t} />) : <Text style={s.meta}>아직 신청한 투어가 없어요</Text>}

      <Pressable style={s.out} onPress={logout} accessibilityRole="button"><Text style={s.outText}>로그아웃</Text></Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 18, gap: 6 },
  name: { fontSize: 26, fontWeight: '900', color: C.text },
  badges: { flexDirection: 'row', gap: 8 },
  badge: { fontSize: 14, fontWeight: '800', color: C.sub, backgroundColor: C.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  badgeOn: { color: C.main, backgroundColor: C.mainSoft },
  biz: { color: C.biz, backgroundColor: C.bizSoft },
  meta: { fontSize: 15, color: C.sub },
  h2: { fontSize: 20, fontWeight: '800', color: C.text, marginTop: 10 },
  go: { minHeight: 52, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  goText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  out: { minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', marginTop: 16 },
  outText: { fontSize: 17, fontWeight: '800', color: C.warn },
});
