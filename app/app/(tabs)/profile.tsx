import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LangPicker from '../../components/LangPicker';
import TourCard from '../../components/TourCard';
import { logout, useAuth } from '../../lib/auth';
import { LEVELS, levelOf, toNext } from '../../lib/badge';
import { confirmApp, useApps, useReviews, useTours, won } from '../../lib/data';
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
  const reviews = useReviews();
  if (!user)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: PAGE, paddingTop: top + 16, gap: 14 }}>
        <View style={s.nameRow}>
          <Text style={s.name}>프로필</Text>
          <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityRole="button" accessibilityLabel="설정"><Ionicons name="settings-outline" size={24} color={C.sub} /></Pressable>
        </View>
        <View style={s.card}>
          <Text style={s.h2}>로그인하면 투어를 등록하고 신청할 수 있어요</Text>
          <Pressable style={s.go} onPress={() => router.push('/login')} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
          <Pressable style={s.out} onPress={() => router.push('/signup')} accessibilityRole="button"><Text style={[s.outText, { color: C.main }]}>가입하기</Text></Pressable>
        </View>
        <LangPicker />
      </View>
    );
  const mine = tours.filter((t) => t.hostEmail === user.email);
  const myPosts = posts.filter((p) => p.authorEmail === user.email);
  // 인기도 = 내 투어의 인기도 + 내 포스트가 받은 공감 (블로그로도 인기도가 오른다)
  const pop = mine.reduce((a, t) => a + t.popularity, 0) + myPosts.reduce((a, p) => a + p.likedBy.length, 0);
  const lv = levelOf(pop);
  const next = toNext(pop);
  const applied = apps.filter((a) => a.email === user.email).map((a) => ({ a, t: tours.find((t) => t.id === a.tourId) })).filter((x) => !!x.t);
  const received = apps.filter((a) => mine.some((t) => t.id === a.tourId));
  const doneTours = received.filter((a) => a.status === '확정').length;
  const gotReviews = reviews.filter((r) => mine.some((t) => t.id === r.tourId)).length;
  const lower = [...LEVELS].reverse().find((l) => l.min <= pop)!.min;
  const upper = [...LEVELS].reverse().find((l) => l.min > pop)?.min ?? lower;
  const ratio = upper === lower ? 1 : (pop - lower) / (upper - lower);

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, paddingTop: top + 16, gap: 14 }}>
      <View style={s.card}>
        <View style={s.nameRow}>
          <Text style={s.name}>{user.name}</Text>
          <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityRole="button" accessibilityLabel="설정"><Ionicons name="settings-outline" size={24} color={C.sub} /></Pressable>
        </View>
        <View style={s.badges}>
          <Text style={[s.badge, lv.verified && s.badgeOn]}>{lv.verified ? '인증 ' : ''}{lv.name}</Text>
          {mine.some((t) => t.business) && <Text style={[s.badge, s.biz]}>사업자</Text>}
        </View>
        <Text style={s.meta}>인기도 {pop}점</Text>
        <View style={s.bar}><View style={[s.barFill, { width: `${Math.round(ratio * 100)}%` }]} /></View>
        <Text style={s.meta}>{next === null ? '가장 높은 등급이에요' : `다음 등급까지 ${next}점`}</Text>
        <View style={s.stats}>
          <View style={s.stat}><Text style={s.statNum}>{doneTours}회</Text><Text style={s.statLabel}>진행한 투어</Text></View>
          <View style={s.stat}><Text style={s.statNum}>{myPosts.length}편</Text><Text style={s.statLabel}>포스트</Text></View>
          <View style={s.stat}><Text style={s.statNum}>{gotReviews}개</Text><Text style={s.statLabel}>받은 후기</Text></View>
        </View>
      </View>

      <Text style={s.h2}>보유 뱃지</Text>
      <View style={s.badgeRow}>
        {[
          { name: '인증 등급', on: lv.verified },
          { name: '사업자', on: mine.some((t) => t.business) },
          { name: '신원 인증', on: false },
          { name: '현지 거주', on: false },
          { name: '안전 교육', on: false },
          { name: '응답 우수', on: false },
        ].map((b) => (
          <View key={b.name} style={[s.bdg, b.on && s.bdgOn]}>
            <Ionicons name={b.on ? 'shield-checkmark' : 'lock-closed-outline'} size={16} color={b.on ? C.main : C.sub} />
            <Text style={[s.bdgText, b.on && { color: C.main }]}>{b.name}</Text>
          </View>
        ))}
      </View>
      <Text style={s.meta}>신원 인증, 현지 거주, 안전 교육, 응답 우수는 서버가 연결되면 심사 뒤에 받을 수 있어요</Text>

      <Text style={s.h2}>내가 연 투어 ({mine.length})</Text>
      {mine.length ? mine.map((t) => <TourCard key={t.id} t={t} />) : <Text style={s.meta}>투어 탭에서 첫 투어를 등록해 보세요</Text>}

      <Text style={s.h2}>받은 신청 ({received.length})</Text>
      {received.length ? received.map((a) => {
        const t = mine.find((x) => x.id === a.tourId)!;
        return (
          <View key={a.id} style={s.card}>
            <Text style={s.meta}>{t.title}</Text>
            <Text style={s.appName}>{a.name}, {a.people}명, {won(t.price * a.people)}</Text>
            {a.status === '대기' ? (
              <Pressable style={s.go} onPress={() => confirmApp(a.id)} accessibilityRole="button"><Text style={s.goText}>확정하기</Text></Pressable>
            ) : (
              <Text style={[s.badge, s.biz]}>확정했어요</Text>
            )}
          </View>
        );
      }) : <Text style={s.meta}>아직 받은 신청이 없어요</Text>}

      <Text style={s.h2}>내가 쓴 포스트 ({myPosts.length})</Text>
      {myPosts.length ? myPosts.map((p) => <Text key={p.id} style={s.meta}>{p.title}, 공감 {p.likedBy.length}</Text>) : <Text style={s.meta}>포스트를 쓰면 인기도가 올라요</Text>}

      <Text style={s.h2}>신청한 투어 ({applied.length})</Text>
      {applied.length ? applied.map(({ a, t }) => t && (
        <View key={a.id} style={{ gap: 6 }}>
          <Text style={[s.badge, a.status === '확정' ? s.biz : s.badgeOn, { alignSelf: 'flex-start' }]}>{a.status}</Text>
          <TourCard t={t} />
        </View>
      )) : <Text style={s.meta}>아직 신청한 투어가 없어요</Text>}

      <LangPicker />

      <Pressable style={s.out} onPress={() => router.push('/ranking')} accessibilityRole="button"><Text style={[s.outText, { color: C.main }]}>진행자 랭킹 보기</Text></Pressable>
      <Pressable style={s.out} onPress={logout} accessibilityRole="button"><Text style={s.outText}>로그아웃</Text></Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 18, gap: 6 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4, backgroundColor: C.main },
  stats: { flexDirection: 'row', marginTop: 8 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statNum: { fontSize: 18, fontWeight: '900', color: C.text },
  statLabel: { fontSize: 12, color: C.sub },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  bdg: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 8 },
  bdgOn: { backgroundColor: C.mainSoft, borderColor: C.main },
  bdgText: { fontSize: 14, fontWeight: '800', color: C.sub },
  appName: { fontSize: 16, fontWeight: '800', color: C.text },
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
