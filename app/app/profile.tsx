import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MiniTour from '../components/MiniTour';
import PostCard from '../components/PostCard';
import ProfileHead, { Reviews, Section } from '../components/ProfileHead';
import Header, { HeaderIcon } from '../components/Header';
import { useAuth } from '../lib/auth';
import { confirmApp, useApps, useTours, when, won } from '../lib/data';
import { go } from '../lib/nav';
import RecordStrip from '../components/RecordStrip';
import { useRecords } from '../lib/records';
import { usePeople } from '../lib/people';
import { C, PAGE } from '../lib/theme';

// 내 프로필 탭: 등급과 소개, 받은 신청, 내가 연 투어, 신청한 투어, 내 포스트, 받은 후기
export default function Profile() {
  const { user } = useAuth();
  const router = useRouter();
  const tours = useTours();
  const apps = useApps();
  const people = usePeople();
  const [err, setErr] = useState('');

  const header = <Header title="내 프로필" right={<HeaderIcon name="settings-outline" label="설정" onPress={() => go(router, '/settings')} />} />;

  if (!user)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {header}
        <View style={s.guest}>
          <Text style={s.h2}>로그인하면 투어를 등록하고 신청할 수 있어요</Text>
          <Pressable style={s.go} onPress={() => go(router, '/login')} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
          <Pressable style={s.line} onPress={() => go(router, '/signup')} accessibilityRole="button"><Text style={[s.goText, { color: C.main }]}>가입하기</Text></Pressable>
        </View>
      </View>
    );

  const person = people.find((x) => x.key === user.id);
  const mine = tours.filter((t) => t.hostId === user.id);
  const received = apps.filter((a) => mine.some((t) => t.id === a.tourId));
  const myRecs = useRecords().filter((r) => r.userId === user.id);
  const pending = received.filter((a) => a.status === '대기').length;
  const applied = apps.filter((a) => a.userId === user.id).map((a) => ({ a, t: tours.find((t) => t.id === a.tourId) })).filter((x) => !!x.t);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {person && <ProfileHead p={person} me />}

        <Section title={`받은 신청 ${pending || ''}`.trim()} />
        {!!err && <Text style={s.err}>{err}</Text>}
        <View style={s.list}>
          {received.map((a) => {
            const t = mine.find((x) => x.id === a.tourId)!;
            return (
              <View key={a.id} style={s.app}>
                <View style={{ flex: 1 }}>
                  <Text style={s.appTour} numberOfLines={1}>{t.title}</Text>
                  <Text style={s.appLine}>{a.name}, {a.people}명, {won(a.amount || t.price)} 결제 완료</Text>
                </View>
                {a.status === '대기' ? (
                  <Pressable style={s.confirm} onPress={() => confirmApp(a.id).catch((e) => setErr(e instanceof Error ? e.message : '확정하지 못했어요'))} accessibilityRole="button"><Text style={s.confirmText}>확정</Text></Pressable>
                ) : (
                  <Text style={s.done}>확정했어요</Text>
                )}
              </View>
            );
          })}
          {!received.length && <Text style={s.empty}>아직 받은 신청이 없어요</Text>}
        </View>

        <Section title={`내가 연 투어 ${mine.length}`} />
        <View style={s.list}>
          {mine.map((t) => <MiniTour key={t.id} t={t} sub={[when(t), won(t.price)].filter(Boolean).join('   ')} />)}
          {!mine.length && (
            <View style={s.emptyBox}><Ionicons name="map-outline" size={26} color={C.main} /><Text style={s.empty}>가운데 + 버튼으로 첫 투어를 등록해 보세요</Text></View>
          )}
        </View>

        <Section title={`신청한 투어 ${applied.length}`} />
        <View style={s.list}>
          {applied.map(({ a, t }) => t && <MiniTour key={a.id} t={t} sub={`${a.people}명, ${won(a.amount || t.price)}`} tag={a.status === '확정' ? '확정' : '대기'} tagTone={a.status === '확정' ? 'ok' : 'wait'} />)}
          {!applied.length && <Text style={s.empty}>아직 신청한 투어가 없어요</Text>}
        </View>

        <Section title={`내 여행 기록 ${myRecs.length}`} right={<Pressable onPress={() => go(router, { pathname: '/map', params: { user: user.id } })} accessibilityRole="button" style={s.more}><Text style={s.moreText}>지도에서 보기</Text></Pressable>} />
        <RecordStrip recs={myRecs} onMap={() => go(router, { pathname: '/map', params: { user: user.id } })} />

        <Section title={`내 포스트 ${person?.posts.length ?? 0}`} right={<Pressable onPress={() => go(router, '/posts')} accessibilityRole="button" style={s.more}><Text style={s.moreText}>포스트 보기</Text></Pressable>} />
        {(person?.posts ?? []).map((p) => <PostCard key={p.id} p={p} />)}
        {!person?.posts.length && <Text style={[s.empty, { paddingHorizontal: PAGE }]}>포스트를 쓰면 인기도가 올라요</Text>}

        {person && <Reviews p={person} />}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  guest: { padding: PAGE, gap: 12 },
  h2: { fontSize: 18, fontWeight: '900', color: C.text },
  go: { height: 54, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  line: { height: 54, borderRadius: 14, borderWidth: 1.5, borderColor: C.chip, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  list: { paddingHorizontal: PAGE, gap: 8 },
  app: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14 },
  appTour: { fontSize: 13, color: C.sub },
  appLine: { fontSize: 15, fontWeight: '800', color: C.text, marginTop: 2 },
  confirm: { height: 44, paddingHorizontal: 18, borderRadius: 12, backgroundColor: C.main, justifyContent: 'center' },
  confirmText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  done: { fontSize: 13, fontWeight: '800', color: C.bizText, backgroundColor: C.bizSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, overflow: 'hidden' },
  empty: { fontSize: 14, color: C.sub, textAlign: 'center', paddingVertical: 14 },
  emptyBox: { alignItems: 'center', gap: 6, padding: 18, borderRadius: 16, backgroundColor: C.mainSoft },
  err: { color: C.warn, fontSize: 14, fontWeight: '700', paddingHorizontal: PAGE, marginBottom: 6 },
  more: { minHeight: 44, justifyContent: 'center' },
  moreText: { fontSize: 14, fontWeight: '800', color: C.main },
});
