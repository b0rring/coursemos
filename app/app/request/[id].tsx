import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Avatar from '../../components/Avatar';
import BottomBar from '../../components/BottomBar';
import Btn from '../../components/Btn';
import CosmosBadge from '../../components/CosmosBadge';
import Header, { HeaderIcon } from '../../components/Header';
import PhotoPager from '../../components/PhotoPager';
import { budgetText, dateText, timeText } from '../../components/RequestCard';
import { useAuth } from '../../lib/auth';
import { ask } from '../../lib/confirm';
import { go } from '../../lib/nav';
import { usePeople } from '../../lib/people';
import { ago } from '../../lib/posts';
import { deleteRequest, offerRequest, toggleClosed, useRequests } from '../../lib/requests';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

const Cell = ({ label, value }: { label: string; value: string }) => (
  <View style={s.cell}><Text style={s.cellLabel}>{label}</Text><Text style={s.cellValue}>{value}</Text></View>
);

// 코스 구인글 상세: 진행자는 "코스 제안하기"로 쓴 사람과 대화를 시작하고, 쓴 사람은 마감하거나 지운다
export default function RequestDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const r = useRequests().find((x) => x.id === id);
  const owner = usePeople().find((p) => p.key === r?.ownerId);
  const { user } = useAuth();
  const router = useRouter();
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (!r) return <View style={{ flex: 1, backgroundColor: C.bg }}><Header title="코스 구인글" /><Text style={{ padding: PAGE }}>구인글을 찾을 수 없어요</Text></View>;
  const mine = user?.id === r.ownerId;

  const offer = async () => {
    if (!user) return go(router, '/login');
    setBusy(true);
    setErr('');
    try {
      go(router, { pathname: '/chat/[id]', params: { id: await offerRequest(r.id) } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '제안하지 못했어요');
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header
        title="코스 구인글"
        right={mine
          ? <HeaderIcon name="trash-outline" label="삭제" onPress={async () => { if (await ask('구인글을 지울까요?', '지운 글은 되돌릴 수 없어요')) { await deleteRequest(r.id).catch(() => {}); router.back(); } }} />
          : <HeaderIcon name="flag-outline" label="신고하기" onPress={() => reportTarget('post', r.id)} />}
      />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {r.photos.length > 0 && <PhotoPager photos={r.photos} hue={200} height={240} />}
        <View style={s.sheet}>
          <View style={s.line}>
            <Ionicons name="location-outline" size={16} color={C.main} />
            <Text style={s.region}>{r.region}</Text>
            <Text style={[s.state, r.closed && s.stateOff]}>{r.closed ? '마감' : '구하는 중'}</Text>
          </View>
          <Text style={s.title}>{r.title}</Text>
          <Pressable style={s.by} onPress={() => go(router, { pathname: '/user/[key]', params: { key: r.ownerId } })} accessibilityRole="button">
            <Avatar uri={owner?.avatar} name={r.owner} size={40} />
            <View>
              <View style={s.line}><Text style={s.name}>{r.owner}</Text><CosmosBadge popularity={owner?.popularity ?? 0} size={18} /></View>
              <Text style={s.ago}>{ago(r.at)}</Text>
            </View>
          </Pressable>
          <View style={s.grid}>
            <Cell label="여행 날짜" value={dateText(r.date)} />
            <Cell label="기간" value={r.days} />
            <Cell label="시간대" value={timeText(r)} />
            <Cell label="인원" value={`${r.people}명`} />
            <Cell label="예산" value={budgetText(r.budget)} />
          </View>
          <Text style={s.h2}>원하는 코스</Text>
          <Text style={s.body}>{r.body}</Text>
          {!mine && <Text style={s.note}>제안하기를 누르면 이 분과 채팅이 열려요. 결제와 연락은 앱 안에서만 해 주세요.</Text>}
          {!!err && <Text style={s.err}>{err}</Text>}
        </View>
      </ScrollView>
      <BottomBar>
        {mine ? (
          <Btn tone="line" label={r.closed ? '다시 구하기' : '구인 마감하기'} onPress={() => toggleClosed(r.id).catch((e) => setErr(e instanceof Error ? e.message : ''))} />
        ) : (
          <Btn label={r.closed ? '마감된 구인글이에요' : '코스 제안하기'} disabled={busy || r.closed} onPress={offer} />
        )}
      </BottomBar>
    </View>
  );
}

const s = StyleSheet.create({
  sheet: { backgroundColor: '#fff', padding: 20, gap: 14 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  region: { fontSize: 14, fontWeight: '800', color: C.main, flex: 1 },
  state: { fontSize: 12, fontWeight: '800', color: C.bizText, backgroundColor: C.bizSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  stateOff: { color: C.sub, backgroundColor: C.soft2 },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '900', letterSpacing: -0.5, color: C.text },
  by: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { fontSize: 15, fontWeight: '800', color: C.text },
  ago: { fontSize: 12, color: C.sub },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '48.5%', backgroundColor: C.bg, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 12 },
  cellLabel: { fontSize: 12, fontWeight: '700', color: C.sub },
  cellValue: { fontSize: 15, fontWeight: '800', color: C.text },
  h2: { fontSize: 17, fontWeight: '900', color: C.text, marginTop: 4 },
  body: { fontSize: 16, lineHeight: 26, color: C.text },
  note: { fontSize: 13, lineHeight: 19, color: C.sub, backgroundColor: C.mainSoft, borderRadius: 12, padding: 12 },
  err: { color: C.warn, fontSize: 14, fontWeight: '700' },
});
