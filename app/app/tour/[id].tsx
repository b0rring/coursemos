import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import BottomBar from '../../components/BottomBar';
import Btn from '../../components/Btn';
import CosmosBadge from '../../components/CosmosBadge';
import PhotoPager from '../../components/PhotoPager';
import RouteMap from '../../components/RouteMap';
import { useAuth } from '../../lib/auth';
import { openRoom } from '../../lib/chat';
import FavButton from '../../components/FavButton';
import { ask } from '../../lib/confirm';
import { addReview, cancelApp, deleteTour, useApps, useReviews, useTours, when, won } from '../../lib/data';
import { go } from '../../lib/nav';
import { tourKey, usePeople } from '../../lib/people';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

// "09:30 항구 마을 만남"처럼 시간으로 시작하는 줄이 둘 이상이면 점과 선이 이어진 타임라인으로, 아니면 글 그대로 보여 준다
function Timeline({ plan }: { plan: string }) {
  const lines = plan.split(String.fromCharCode(10)).map((l) => l.trim()).filter(Boolean);
  const timed = lines.filter((l) => /^\d{1,2}:\d{2}\s+/.test(l)).length;
  if (timed < 2) return <Text style={s.plan}>{plan}</Text>;
  return (
    <View>
      {lines.map((l, i) => {
        const m = l.match(/^(\d{1,2}:\d{2})\s+(.+)$/);
        return (
          <View key={i} style={s.tl}>
            <Text style={s.tlTime}>{m ? m[1] : ''}</Text>
            <View style={{ alignItems: 'center' }}>
              <View style={s.tlDot} />
              {i < lines.length - 1 && <View style={s.tlRail} />}
            </View>
            <Text style={s.tlText}>{m ? m[2] : l}</Text>
          </View>
        );
      })}
    </View>
  );
}

const Cell = ({ label, value }: { label: string; value: string }) => (
  <View style={s.cell}>
    <Text style={s.cellLabel}>{label}</Text>
    <Text style={s.cellValue}>{value}</Text>
  </View>
);

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTours().find((x) => x.id === id);
  const { user } = useAuth();
  const mine = useApps().find((a) => a.tourId === id && a.userId === user?.id && a.status !== '취소');
  const reviews = useReviews().filter((r) => r.tourId === id);
  const people = usePeople();
  const host = people.find((p) => p.key === (t ? tourKey(t) : ''));
  const top = useSafeAreaInsets().top;
  const [n, setN] = useState(1);
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  if (!t) return <Text style={{ padding: PAGE, paddingTop: top + 20 }}>투어를 찾을 수 없어요</Text>;

  const isHost = !!user && t.hostId === user.id;
  const reviewed = !!user && reviews.some((r) => r.userId === user.id);
  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : '';
  const canApply = !isHost && !mine && !t.closed;

  // 서버에 보내는 일은 실패할 수 있어서 안내를 보여 준다
  const act = async (f: () => Promise<unknown>) => {
    if (!user) return go(router, '/login');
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
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: canApply ? 24 : 40 }} keyboardShouldPersistTaps="handled">
        <View>
          <PhotoPager photos={t.photos} hue={t.hue} biz={t.business} height={280 + top} />
          <Pressable style={[s.round, { left: 12, top: top + 12 }]} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityRole="button" accessibilityLabel="뒤로">
            <Ionicons name="chevron-back" size={22} color={C.text} />
          </Pressable>
          <FavButton id={t.id} size={22} style={{ position: 'absolute', right: 60, top: top + 12, width: 44, height: 44, borderRadius: 22 }} />
          <Pressable style={[s.round, { right: 12, top: top + 12 }]} onPress={() => reportTarget('tour', t.id)} accessibilityRole="button" accessibilityLabel="신고하기">
            <Ionicons name="flag-outline" size={20} color={C.sub} />
          </Pressable>
        </View>

        <View style={s.sheet}>
          <View style={s.line}>
            <Ionicons name="location-outline" size={16} color={C.main} />
            <Text style={s.region}>{t.region}</Text>
          </View>
          <Text style={s.title}>{t.title}</Text>
          <Pressable style={s.host} onPress={() => go(router, { pathname: '/user/[key]', params: { key: tourKey(t) } })} accessibilityRole="button">
            <Avatar uri={host?.avatar} name={t.host} size={44} />
            <View style={{ flex: 1 }}>
              <View style={s.line}>
                <Text style={s.hostName}>{t.host}</Text>
                <CosmosBadge popularity={host?.popularity ?? 0} size={20} />
              </View>
              {!!host?.bio && (
                <View style={[s.line, { marginTop: 2 }]}>
                  <Ionicons name="sparkles-outline" size={14} color={C.main} />
                  <Text style={s.hostBio} numberOfLines={1}>{host.bio}</Text>
                </View>
              )}
            </View>
            <Ionicons name="chevron-forward" size={18} color={C.sub} />
          </Pressable>
          <View style={s.grid}>
            {!!when(t) && <Cell label="날짜" value={when(t)} />}
            <Cell label="기간" value={t.days} />
            <Cell label="인원" value={`최대 ${t.capacity}명`} />
            <Cell label="투어 1회 금액" value={won(t.price)} />
          </View>
          {!isHost && (
            <Btn
              tone="line"
              label="진행자에게 문의하기"
              disabled={busy}
              icon={<Ionicons name="chatbubble-outline" size={18} color={C.mainDeep} />}
              onPress={() => act(async () => go(router, { pathname: '/chat/[id]', params: { id: await openRoom(t.hostId, t.title) } }))}
            />
          )}
          {isHost ? (
            <View style={s.done}><Text style={s.doneText}>내가 올린 투어예요</Text><Text style={s.doneSub}>들어온 신청은 프로필에서 확정해요</Text>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 6 }}>
                <Btn tone="line" label="수정" style={{ flex: 1 }} onPress={() => go(router, { pathname: '/tour/new', params: { edit: t.id } })} />
                <Btn tone="plain" label="삭제" style={{ flex: 1, minHeight: 48 }} onPress={async () => {
                  if (!(await ask('투어를 지울까요?', '받은 신청도 함께 사라져요. 확정된 신청이 있으면 지울 수 없어요'))) return;
                  try { await deleteTour(t.id); router.back(); } catch (e) { setErr(e instanceof Error ? e.message : '지우지 못했어요'); }
                }} />
              </View></View>
          ) : mine ? (
            <View style={s.done}>
              <Text style={s.doneText}>결제하고 신청했어요, {mine.status === '대기' ? '확정 대기' : '확정'}</Text>
              <Text style={s.doneSub}>{mine.people}명, {won(mine.amount || t.price)}</Text>
              <Text style={s.doneSub}>{mine.status === '대기' ? '진행자가 확정하면 알려 드려요' : '진행자가 확정했어요'}</Text>
              <Btn tone="plain" label="신청 취소" style={{ minHeight: 46, marginTop: 6 }} onPress={async () => {
                if (!(await ask('신청을 취소할까요?', '진행자에게 알림이 가요', '신청 취소'))) return;
                try { await cancelApp(mine.id); } catch (e) { setErr(e instanceof Error ? e.message : '취소하지 못했어요'); }
              }} />
            </View>
          ) : null}
          {t.closed && !mine && !isHost && <View style={s.done}><Text style={[s.doneText, { color: C.warnText }]}>마감된 투어예요</Text><Text style={s.doneSub}>이미 한 팀이 결제해서 더 받을 수 없어요. 취소가 생기면 다시 열려요</Text></View>}
          {!!err && <Text style={s.err}>{err}</Text>}
        </View>

        <View style={s.block}>
          <Text style={s.h2}>투어 일정</Text>
          <Timeline plan={t.plan} />
        </View>

        {t.stops.length > 0 && (
          <View style={s.block}>
            <View style={s.blockHead}><Text style={s.h2}>코스 지도</Text><Text style={s.headSub}>{t.stops.length}곳</Text></View>
            <RouteMap stops={t.stops} height={220} />
            <View style={s.stops}>
              {t.stops.map((st, i) => (
                <View key={i} style={s.stop}>
                  <View style={s.num}><Text style={s.numText}>{i + 1}</Text></View>
                  <Text style={s.stopName}>{st.name}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={s.block}>
          <View style={s.blockHead}>
            <Text style={s.h2}>후기 {reviews.length}개</Text>
            {!!avg && <Text style={s.avg}>평균 {avg}점</Text>}
          </View>
          {mine?.status === '확정' && !reviewed && (
            <View style={s.form}>
              <View style={s.stars}>
                {[1, 2, 3, 4, 5].map((v) => (
                  <Pressable key={v} onPress={() => setRating(v)} hitSlop={6} accessibilityLabel={`${v}점`}>
                    <Ionicons name={v <= rating ? 'star' : 'star-outline'} size={30} color={C.star} />
                  </Pressable>
                ))}
              </View>
              <TextInput style={s.input} placeholder="어떠셨나요?" placeholderTextColor={C.sub} value={text} onChangeText={setText} multiline />
              <Btn label="후기 남기기" onPress={() => text.trim() && act(async () => (await addReview({ tourId: t.id, rating, text: text.trim() }), setText('')))} />
            </View>
          )}
          {reviews.map((r) => (
            <View key={r.id} style={s.review}>
              <View style={s.rtop}><Text style={s.rname}>{r.author}</Text><Text style={s.stars2}>{'★'.repeat(r.rating)}</Text></View>
              <Text style={s.rtext}>{r.text}</Text>
            </View>
          ))}
          {!reviews.length && <Text style={s.doneSub}>아직 후기가 없어요. 확정된 신청자만 후기를 쓸 수 있어요</Text>}
        </View>
      </ScrollView>

      {canApply && (
        <BottomBar row>
          <View style={s.step}>
            <Pressable style={s.sb} onPress={() => setN(Math.max(1, n - 1))} accessibilityLabel="인원 줄이기"><Text style={s.sbt}>−</Text></Pressable>
            <Text style={s.n}>{n}명</Text>
            <Pressable style={s.sb} onPress={() => setN(Math.min(t.capacity, n + 1))} accessibilityLabel="인원 늘리기"><Text style={s.sbt}>+</Text></Pressable>
          </View>
          <Btn
            style={{ flex: 1, minHeight: 52 }}
            label={user ? `${won(t.price)} 신청하기` : '로그인하고 신청하기'}
            disabled={busy}
            onPress={() => act(async () => go(router, { pathname: '/pay/[id]', params: { id: t.id, people: String(n) } }))}
          />
        </BottomBar>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  round: { position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, marginTop: -22, padding: 20, paddingTop: 22, gap: 12 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  region: { fontSize: 14, fontWeight: '800', color: C.main },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '900', letterSpacing: -0.5, color: C.text },
  host: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: C.bg, borderRadius: 16 },
  hostName: { fontSize: 16, fontWeight: '800', color: C.text },
  hostBio: { flex: 1, fontSize: 13, color: C.sub },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48.5%', backgroundColor: C.bg, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  cellLabel: { fontSize: 12, fontWeight: '700', color: C.sub },
  cellValue: { fontSize: 15, fontWeight: '800', color: C.text },
  done: { backgroundColor: C.bizSoft, borderRadius: 14, padding: 16, gap: 4 },
  doneText: { fontSize: 16, fontWeight: '800', color: C.bizText },
  doneSub: { fontSize: 14, color: C.sub },
  err: { color: C.warn, fontSize: 14, fontWeight: '700' },
  block: { backgroundColor: C.card, marginTop: 10, padding: 20, gap: 12 },
  blockHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  h2: { fontSize: 18, fontWeight: '900', color: C.text },
  headSub: { fontSize: 14, fontWeight: '700', color: C.sub },
  avg: { fontSize: 14, fontWeight: '800', color: C.gold },
  plan: { fontSize: 15, lineHeight: 24, color: C.body },
  tl: { flexDirection: 'row', gap: 14 },
  tlTime: { width: 46, fontSize: 14, fontWeight: '800', color: C.main, paddingTop: 1 },
  tlDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.main, marginTop: 5 },
  tlRail: { flex: 1, width: 2, backgroundColor: C.field, marginTop: 4 },
  tlText: { flex: 1, fontSize: 15, fontWeight: '800', color: C.text, paddingBottom: 16 },
  stops: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stop: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.bg, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8 },
  num: { width: 18, height: 18, borderRadius: 9, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  stopName: { fontSize: 13, fontWeight: '700', color: C.body },
  form: { gap: 10, backgroundColor: C.bg, borderRadius: 14, padding: 14 },
  stars: { flexDirection: 'row', gap: 4 },
  input: { minHeight: 80, borderRadius: 12, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', padding: 12, fontSize: 15, color: C.text, textAlignVertical: 'top' },
  review: { borderTopWidth: 1, borderTopColor: C.rule, paddingTop: 12, gap: 4 },
  rtop: { flexDirection: 'row', justifyContent: 'space-between' },
  rname: { fontSize: 14, fontWeight: '800', color: C.text },
  stars2: { color: C.star },
  rtext: { fontSize: 14, lineHeight: 21, color: C.body },
  step: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: C.field, borderRadius: 14, height: 52 },
  sb: { width: 44, height: 50, alignItems: 'center', justifyContent: 'center' },
  sbt: { fontSize: 22, fontWeight: '700', color: C.text },
  n: { width: 40, textAlign: 'center', fontSize: 16, fontWeight: '900', color: C.text },
});
