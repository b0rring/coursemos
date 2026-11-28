import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import BottomBar from '../../components/BottomBar';
import Btn from '../../components/Btn';
import Header, { HeaderIcon } from '../../components/Header';
import MiniTour from '../../components/MiniTour';
import PostCard from '../../components/PostCard';
import ProfileHead, { Reviews, Section } from '../../components/ProfileHead';
import { useAuth } from '../../lib/auth';
import { openRoom } from '../../lib/chat';
import { when, won } from '../../lib/data';
import { go } from '../../lib/nav';
import RecordStrip from '../../components/RecordStrip';
import { useRecords } from '../../lib/records';
import { usePeople } from '../../lib/people';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

// 다른 사람이 보는 프로필: 이름, 사진, 소개글, 등급, 숫자, 그 사람의 투어와 포스트, 받은 후기. 이메일 같은 개인정보와 신청 내역은 없다.
export default function User() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const p = usePeople().find((x) => x.key === key);
  const [err, setErr] = useState('');
  const recs = useRecords().filter((r) => r.userId === key);
  if (!p) return <View style={{ flex: 1, backgroundColor: C.bg }}><Header /><Text style={{ padding: PAGE }}>사람을 찾을 수 없어요</Text></View>;

  const talk = async () => {
    if (!user) return go(router, '/login');
    try {
      go(router, { pathname: '/chat/[id]', params: { id: await openRoom(p.key, '') } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '대화를 열지 못했어요');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header border right={<HeaderIcon name="flag-outline" label="신고하기" onPress={() => reportTarget('user', p.key)} />} />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        <ProfileHead p={p} />
        <Section title={`진행하는 투어 ${p.tours.length}`} />
        <View style={s.list}>
          {p.tours.map((t) => <MiniTour key={t.id} t={t} sub={[t.days, when(t), won(t.price)].filter(Boolean).join('   ')} />)}
          {!p.tours.length && <Text style={s.empty}>아직 연 투어가 없어요</Text>}
        </View>
        <Section title={`여행 기록 ${recs.length}`} right={<Pressable onPress={() => go(router, { pathname: '/map', params: { user: p.key } })} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}><Text style={{ fontSize: 14, fontWeight: '800', color: C.main }}>지도에서 보기</Text></Pressable>} />
        <RecordStrip recs={recs} onMap={() => go(router, { pathname: '/map', params: { user: p.key } })} />
        <Section title={`쓴 포스트 ${p.posts.length}`} />
        {p.posts.map((x) => <PostCard key={x.id} p={x} />)}
        {!p.posts.length && <Text style={[s.empty, { paddingHorizontal: PAGE }]}>아직 쓴 포스트가 없어요</Text>}
        <Reviews p={p} />
        {!!err && <Text style={s.err}>{err}</Text>}
      </ScrollView>
      {user?.id !== p.key && (
        <BottomBar>
          <Btn label="대화하기" icon={<HeaderChat />} onPress={talk} />
        </BottomBar>
      )}
    </View>
  );
}

import { Ionicons } from '@expo/vector-icons';
const HeaderChat = () => <Ionicons name="chatbubble-outline" size={20} color="#fff" />;

const s = StyleSheet.create({
  list: { paddingHorizontal: PAGE, gap: 8 },
  empty: { fontSize: 14, color: C.sub, textAlign: 'center', paddingVertical: 14 },
  err: { color: C.warn, fontSize: 14, fontWeight: '700', padding: PAGE },
});
