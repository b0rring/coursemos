import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ProfileHead from '../../components/ProfileHead';
import TourCard from '../../components/TourCard';
import { useAuth } from '../../lib/auth';
import { confirmApp, useApps, useTours, won } from '../../lib/data';
import { usePeople } from '../../lib/people';
import { usePosts } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

// 프로필 탭 = 내 프로필 (코스모스 등급, 인기도, 내가 연 투어, 받은 신청, 신청한 투어)
export default function Profile() {
  const top = useSafeAreaInsets().top;
  const { user } = useAuth();
  const router = useRouter();
  const tours = useTours();
  const apps = useApps();
  const posts = usePosts();
  const people = usePeople();
  const [err, setErr] = useState('');

  const gear = (
    <Pressable onPress={() => router.push('/settings')} hitSlop={10} accessibilityRole="button" accessibilityLabel="설정">
      <Ionicons name="settings-outline" size={24} color={C.sub} />
    </Pressable>
  );

  if (!user)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, padding: PAGE, paddingTop: top + 16, gap: 14 }}>
        <View style={s.nameRow}>
          <Text style={s.name}>프로필</Text>
          {gear}
        </View>
        <View style={s.card}>
          <Text style={s.h2}>로그인하면 투어를 등록하고 신청할 수 있어요</Text>
          <Pressable style={s.go} onPress={() => router.push('/login')} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
          <Pressable style={s.out} onPress={() => router.push('/signup')} accessibilityRole="button"><Text style={[s.outText, { color: C.main }]}>가입하기</Text></Pressable>
        </View>
      </View>
    );

  const person = people.find((x) => x.key === user.id);
  const mine = tours.filter((t) => t.hostId === user.id);
  const myPosts = posts.filter((p) => p.authorId === user.id);
  const applied = apps.filter((a) => a.userId === user.id).map((a) => ({ a, t: tours.find((t) => t.id === a.tourId) })).filter((x) => !!x.t);
  const received = apps.filter((a) => mine.some((t) => t.id === a.tourId));

  return (
    <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingTop: top + 8, paddingBottom: 40, gap: 14 }}>
      <View style={[s.nameRow, { paddingHorizontal: PAGE }]}>
        <Text style={s.name}>내 프로필</Text>
        {gear}
      </View>
      {person && <ProfileHead p={person} me />}
      <View style={{ paddingHorizontal: PAGE, gap: 14 }}>
      <Text style={s.h2}>내가 연 투어 ({mine.length})</Text>
      {mine.length ? mine.map((t) => <TourCard key={t.id} t={t} />) : <Text style={s.meta}>가운데 + 버튼으로 첫 투어를 등록해 보세요</Text>}

      <Text style={s.h2}>받은 신청 ({received.length})</Text>
      {!!err && <Text style={s.err}>{err}</Text>}
      {received.length ? received.map((a) => {
        const t = mine.find((x) => x.id === a.tourId)!;
        return (
          <View key={a.id} style={s.card}>
            <Text style={s.meta}>{t.title}</Text>
            <Text style={s.appName}>{a.name}, {a.people}명, {won(t.price * a.people)}</Text>
            {a.status === '대기' ? (
              <Pressable style={s.go} onPress={() => confirmApp(a.id).catch((e) => setErr(e instanceof Error ? e.message : '확정하지 못했어요'))} accessibilityRole="button"><Text style={s.goText}>확정하기</Text></Pressable>
            ) : (
              <Text style={[s.badge, s.badgeOk]}>확정했어요</Text>
            )}
          </View>
        );
      }) : <Text style={s.meta}>아직 받은 신청이 없어요</Text>}

      <Text style={s.h2}>내가 쓴 포스트 ({myPosts.length})</Text>
      {myPosts.length ? myPosts.map((p) => <Text key={p.id} style={s.meta}>{p.title}, 공감 {p.likedBy.length}</Text>) : <Text style={s.meta}>포스트를 쓰면 인기도가 올라요</Text>}

      <Text style={s.h2}>신청한 투어 ({applied.length})</Text>
      {applied.length ? applied.map(({ a, t }) => t && (
        <View key={a.id} style={{ gap: 6 }}>
          <Text style={[s.badge, a.status === '확정' ? s.badgeOk : s.badgeWait]}>{a.status}</Text>
          <TourCard t={t} />
        </View>
      )) : <Text style={s.meta}>아직 신청한 투어가 없어요</Text>}

      <Pressable style={s.out} onPress={() => router.push('/ranking')} accessibilityRole="button"><Text style={[s.outText, { color: C.main }]}>진행자 랭킹 보기</Text></Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 18, gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 26, fontWeight: '900', color: C.text },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden' },
  barFill: { height: 8, borderRadius: 4 },
  stats: { flexDirection: 'row', marginTop: 8 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statNum: { fontSize: 18, fontWeight: '900', color: C.text },
  statLabel: { fontSize: 12, color: C.sub },
  badge: { alignSelf: 'flex-start', fontSize: 14, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  badgeOk: { color: C.biz, backgroundColor: C.bizSoft },
  badgeWait: { color: C.main, backgroundColor: C.mainSoft },
  appName: { fontSize: 16, fontWeight: '800', color: C.text },
  meta: { fontSize: 15, color: C.sub },
  err: { color: C.warn, fontSize: 14, fontWeight: '700' },
  h2: { fontSize: 20, fontWeight: '800', color: C.text, marginTop: 10 },
  go: { minHeight: 52, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  goText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  out: { minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  outText: { fontSize: 17, fontWeight: '800', color: C.warn },
});
