import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import CosmosBadge from '../../components/CosmosBadge';
import PhotoPager from '../../components/PhotoPager';
import RouteMap from '../../components/RouteMap';
import TranslateButton from '../../components/TranslateButton';
import { useAuth } from '../../lib/auth';
import { openRoom } from '../../lib/chat';
import { addReview, applyTour, useApps, useReviews, useTours, when, won } from '../../lib/data';
import { tourKey, usePeople } from '../../lib/people';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';
import { useTranslation } from '../../lib/translate';

// "09:30 항구 마을 만남"처럼 시간으로 시작하는 줄이 둘 이상이면 타임라인으로, 아니면 글 그대로 보여 준다
function Timeline({ plan }: { plan: string }) {
  const lines = plan.split(String.fromCharCode(10)).map((l) => l.trim()).filter(Boolean);
  const timed = lines.filter((l) => /^\d{1,2}:\d{2}\s+/.test(l)).length;
  if (timed < 2) return <Text style={s.plan}>{plan}</Text>;
  return (
    <View style={{ gap: 10 }}>
      {lines.map((l, i) => {
        const m = l.match(/^(\d{1,2}:\d{2})\s+(.+)$/);
        return (
          <View key={i} style={s.tl}>
            <Text style={s.tlTime}>{m ? m[1] : ''}</Text>
            <Text style={s.tlText}>{m ? m[2] : l}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTours().find((x) => x.id === id);
  const { user } = useAuth();
  const mine = useApps().find((a) => a.tourId === id && a.userId === user?.id);
  const reviews = useReviews().filter((r) => r.tourId === id);
  const pop = usePeople().find((p) => p.key === (t ? tourKey(t) : ''))?.popularity ?? 0;
  const [n, setN] = useState(1);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const tr = useTranslation([t?.title ?? '', t?.plan ?? '']);
  if (!t) return <Text style={{ padding: PAGE }}>투어를 찾을 수 없어요</Text>;

  const isHost = !!user && t.hostId === user.id;
  const reviewed = !!user && reviews.some((r) => r.userId === user.id);
  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : '';

  // 서버에 보내는 일은 실패할 수 있어서 안내를 보여 준다
  const act = async (f: () => Promise<unknown>) => {
    if (!user) return router.push('/login');
    setErr('');
    setBusy(true);
    try {
      await f();
    } catch (e) {
      setErr(e instanceof Error ? e.message : '처리하지 못했어요');
    }
    setBusy(false);
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: '투어',
          headerBackTitle: '뒤로',
          headerRight: () => (
            <Pressable onPress={() => reportTarget('tour', t.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel="신고">
              <Ionicons name="flag-outline" size={22} color={C.sub} />
            </Pressable>
          ),
        }}
      />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <PhotoPager photos={t.photos} hue={t.hue} biz={t.business} />
        <View style={s.body}>
          <View style={s.line}>
            <Ionicons name="location" size={18} color={C.main} />
            <Text style={s.region}>{t.region}</Text>
          </View>
          <Text style={s.title}>{tr.shown[0]}</Text>
          <Pressable style={s.line} onPress={() => router.push({ pathname: '/user/[key]', params: { key: tourKey(t) } })} accessibilityRole="button">
            <Text style={[s.meta, { color: C.main, fontWeight: '800' }]}>{t.host}</Text>
            <CosmosBadge popularity={pop} size={22} />
          </Pressable>
          <View style={s.line}><Ionicons name="flame-outline" size={18} color={C.sub} /><Text style={s.meta}>인기도 {t.popularity}</Text></View>
          {!!when(t) && <View style={s.line}><Ionicons name="calendar-outline" size={18} color={C.sub} /><Text style={s.meta}>{when(t)}</Text></View>}
          <View style={s.line}><Ionicons name="time-outline" size={18} color={C.sub} /><Text style={s.meta}>{t.days}</Text></View>
          <View style={s.line}><Ionicons name="people-outline" size={18} color={C.sub} /><Text style={s.meta}>최대 {t.capacity}명</Text></View>
          <Text style={s.price}>{won(t.price)} <Text style={s.meta}>1인</Text></Text>
          {!isHost && (
            <Pressable
              style={s.ask}
              onPress={() => act(async () => router.push({ pathname: '/chat/[id]', params: { id: await openRoom(t.hostId, t.title) } }))}
              accessibilityRole="button"
            >
              <Ionicons name="chatbubble-ellipses-outline" size={20} color={C.main} />
              <Text style={s.askText}>진행자에게 문의하기</Text>
            </Pressable>
          )}
          <Text style={s.h2}>투어 일정</Text>
          <Timeline plan={tr.shown[1]} />
          {t.stops.length > 0 && (
            <>
              <Text style={s.h2}>코스 지도, {t.stops.length}곳</Text>
              <RouteMap stops={t.stops} height={280} />
              {t.stops.map((st, i) => (
                <View key={i} style={s.stop}>
                  <View style={s.num}><Text style={s.numText}>{i + 1}</Text></View>
                  <Text style={s.stopName}>{st.name}</Text>
                </View>
              ))}
            </>
          )}
          <TranslateButton lang={tr.lang} translated={tr.translated} busy={tr.busy} err={tr.err} onPress={tr.toggle} />

          {isHost ? (
            <View style={s.done}><Text style={s.doneText}>내가 올린 투어예요</Text><Text style={s.meta}>들어온 신청은 프로필 탭에서 확정해요</Text></View>
          ) : mine ? (
            <View style={s.done}>
              <Text style={s.doneText}>신청했어요, {mine.status}</Text>
              <Text style={s.meta}>{mine.people}명, {won(t.price * mine.people)}</Text>
              <Text style={s.meta}>{mine.status === '대기' ? '진행자가 확정하면 알려 드려요' : '진행자가 확정했어요'}</Text>
            </View>
          ) : (
            <>
              <View style={s.step}>
                <Pressable style={s.sb} onPress={() => setN(Math.max(1, n - 1))} accessibilityLabel="인원 줄이기"><Text style={s.sbt}>−</Text></Pressable>
                <Text style={s.n}>{n}명</Text>
                <Pressable style={s.sb} onPress={() => setN(Math.min(t.capacity, n + 1))} accessibilityLabel="인원 늘리기"><Text style={s.sbt}>+</Text></Pressable>
              </View>
              <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={() => act(() => applyTour(t.id, n))} accessibilityRole="button">
                <Text style={s.goText}>{user ? `${won(t.price * n)} 신청하기` : '로그인하고 신청하기'}</Text>
              </Pressable>
            </>
          )}
          {!!err && <Text style={s.err}>{err}</Text>}

          <Text style={s.h2}>후기 {reviews.length}{avg ? `, 평균 ${avg}점` : ''}</Text>
          {mine?.status === '확정' && !reviewed && (
            <View style={s.form}>
              <View style={s.stars}>
                {[1, 2, 3, 4, 5].map((v) => (
                  <Pressable key={v} onPress={() => setRating(v)} hitSlop={6} accessibilityLabel={`${v}점`}>
                    <Ionicons name={v <= rating ? 'star' : 'star-outline'} size={30} color="#F5A524" />
                  </Pressable>
                ))}
              </View>
              <TextInput style={s.input} placeholder="어떠셨나요?" value={text} onChangeText={setText} multiline />
              <Pressable style={s.go} onPress={() => text.trim() && act(async () => (await addReview({ tourId: t.id, rating, text: text.trim() }), setText('')))} accessibilityRole="button">
                <Text style={s.goText}>후기 남기기</Text>
              </Pressable>
            </View>
          )}
          {reviews.map((r) => (
            <View key={r.id} style={s.review}>
              <Text style={s.rname}>{r.author} <Text style={s.stars2}>{'★'.repeat(r.rating)}</Text></Text>
              <Text style={s.rtext}>{r.text}</Text>
            </View>
          ))}
          {!reviews.length && <Text style={s.meta}>아직 후기가 없어요. 확정된 신청자만 후기를 쓸 수 있어요</Text>}
        </View>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  body: { padding: PAGE, gap: 8 },
  tl: { flexDirection: 'row', gap: 12 },
  tlTime: { width: 52, fontSize: 15, fontWeight: '900', color: C.main },
  tlText: { flex: 1, fontSize: 16, lineHeight: 24, color: C.text },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  num: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontSize: 13, fontWeight: '900' },
  stopName: { fontSize: 16, color: C.text },
  ask: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: C.main, paddingHorizontal: 18, marginTop: 6 },
  askText: { fontSize: 16, fontWeight: '800', color: C.main },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  region: { fontSize: 15, fontWeight: '700', color: C.main },
  title: { fontSize: 24, fontWeight: '900', color: C.text },
  meta: { fontSize: 15, color: C.sub },
  price: { fontSize: 22, fontWeight: '900', color: C.text },
  h2: { fontSize: 18, fontWeight: '800', marginTop: 14, color: C.text },
  plan: { fontSize: 16, lineHeight: 26, color: C.text },
  step: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginTop: 16 },
  sb: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' },
  sbt: { fontSize: 28, fontWeight: '800', color: C.main },
  n: { fontSize: 22, fontWeight: '800', minWidth: 60, textAlign: 'center' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  done: { backgroundColor: C.bizSoft, borderRadius: 14, padding: 16, gap: 4, marginTop: 16 },
  doneText: { fontSize: 18, fontWeight: '800', color: C.biz },
  form: { gap: 8, backgroundColor: C.card, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.line },
  stars: { flexDirection: 'row', gap: 4 },
  input: { minHeight: 80, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 12, fontSize: 16, textAlignVertical: 'top' },
  review: { backgroundColor: C.card, borderRadius: 12, padding: 12, gap: 2, borderWidth: 1, borderColor: C.line },
  rname: { fontSize: 15, fontWeight: '800', color: C.text },
  stars2: { color: '#F5A524' },
  rtext: { fontSize: 15, lineHeight: 22, color: C.text },
});
