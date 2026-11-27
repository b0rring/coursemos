import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../lib/auth';
import { openRoom } from '../../lib/chat';
import { applyTour, useApps, useTours, won } from '../../lib/data';
import { C, PAGE } from '../../lib/theme';

export default function Detail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useTours().find((x) => x.id === id);
  const applied = useApps().find((a) => a.tourId === id);
  const [n, setN] = useState(1);
  const router = useRouter();
  const { user } = useAuth();
  if (!t) return <Text style={{ padding: PAGE }}>투어를 찾을 수 없어요</Text>;
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '투어', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
        <View style={{ height: 200, backgroundColor: `hsl(${t.hue},45%,82%)` }}>{!!t.photo && <Image source={{ uri: t.photo }} style={{ flex: 1 }} />}</View>
        <View style={s.body}>
          <View style={s.line}>
            <Ionicons name="location" size={18} color={C.main} />
            <Text style={s.region}>{t.region}</Text>
            {t.business && (
              <View style={s.biz}>
                <Ionicons name="shield-checkmark" size={14} color={C.biz} />
                <Text style={s.bizText}>사업자 등록 투어</Text>
              </View>
            )}
          </View>
          <Text style={s.title}>{t.title}</Text>
          <View style={s.line}><Ionicons name="person-circle-outline" size={18} color={C.sub} /><Text style={s.meta}>{t.host}</Text></View>
          <View style={s.line}><Ionicons name="flame-outline" size={18} color={C.sub} /><Text style={s.meta}>인기도 {t.popularity}</Text></View>
          <View style={s.line}><Ionicons name="time-outline" size={18} color={C.sub} /><Text style={s.meta}>{t.days}</Text></View>
          <View style={s.line}><Ionicons name="people-outline" size={18} color={C.sub} /><Text style={s.meta}>최대 {t.capacity}명</Text></View>
          <Text style={s.price}>{won(t.price)} <Text style={s.meta}>1인</Text></Text>
          <Pressable
            style={s.ask}
            onPress={() => (user ? router.push({ pathname: '/chat/[id]', params: { id: openRoom(user.email, t.host, t.title) } }) : router.push('/login'))}
            accessibilityRole="button"
          >
            <Ionicons name="chatbubble-ellipses-outline" size={20} color={C.main} />
            <Text style={s.askText}>진행자에게 문의하기</Text>
          </Pressable>
          <Text style={s.h2}>투어 일정</Text>
          <Text style={s.plan}>{t.plan}</Text>
          {applied ? (
            <View style={s.done}>
              <Text style={s.doneText}>신청했어요 ({applied.people}명, {won(t.price * applied.people)})</Text>
              <Text style={s.meta}>진행자가 확정하면 알려 드려요</Text>
            </View>
          ) : (
            <>
              <View style={s.step}>
                <Pressable style={s.sb} onPress={() => setN(Math.max(1, n - 1))} accessibilityLabel="인원 줄이기"><Text style={s.sbt}>−</Text></Pressable>
                <Text style={s.n}>{n}명</Text>
                <Pressable style={s.sb} onPress={() => setN(Math.min(t.capacity, n + 1))} accessibilityLabel="인원 늘리기"><Text style={s.sbt}>+</Text></Pressable>
              </View>
              <Pressable style={s.go} onPress={() => (user ? applyTour(t.id, n) : router.push('/login'))} accessibilityRole="button">
                <Text style={s.goText}>{user ? `${won(t.price * n)} 신청하기` : '로그인하고 신청하기'}</Text>
              </Pressable>
            </>
          )}
        </View>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  body: { padding: PAGE, gap: 8 },
  ask: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: C.main, paddingHorizontal: 18, marginTop: 6 },
  askText: { fontSize: 16, fontWeight: '800', color: C.main },
  line: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  biz: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.bizSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, marginLeft: 6 },
  bizText: { fontSize: 13, fontWeight: '800', color: C.biz },
  region: { fontSize: 15, fontWeight: '700', color: C.main },
  title: { fontSize: 24, fontWeight: '900', color: C.text },
  meta: { fontSize: 15, color: C.sub },
  price: { fontSize: 22, fontWeight: '900', color: C.text },
  h2: { fontSize: 18, fontWeight: '800', marginTop: 12, color: C.text },
  plan: { fontSize: 16, lineHeight: 26, color: C.text },
  step: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, marginTop: 16 },
  sb: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' },
  sbt: { fontSize: 28, fontWeight: '800', color: C.main },
  n: { fontSize: 22, fontWeight: '800', minWidth: 60, textAlign: 'center' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  done: { backgroundColor: C.bizSoft, borderRadius: 14, padding: 16, gap: 4, marginTop: 16 },
  doneText: { fontSize: 18, fontWeight: '800', color: C.biz },
});
