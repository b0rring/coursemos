import { Ionicons } from '@expo/vector-icons';
import { Stack, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import LangPicker from '../components/LangPicker';
import { logout, useAuth } from '../lib/auth';
import { setPref, usePrefs } from '../lib/prefs';
import { C, PAGE } from '../lib/theme';

type Icon = keyof typeof Ionicons.glyphMap;

function Row({ icon, title, sub, onPress, right }: { icon: Icon; title: string; sub?: string; onPress?: () => void; right?: React.ReactNode }) {
  return (
    <Pressable style={s.row} onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined}>
      <Ionicons name={icon} size={24} color={C.main} />
      <View style={{ flex: 1 }}>
        <Text style={s.title}>{title}</Text>
        {!!sub && <Text style={s.sub}>{sub}</Text>}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={20} color={C.sub} /> : null)}
    </Pressable>
  );
}

// 설정: 호스트 메뉴, 앱 설정, 로그인·로그아웃
export default function Settings() {
  const router = useRouter();
  const { user } = useAuth();
  const prefs = usePrefs();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '설정', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 12 }}>
        <Text style={s.h2}>호스트</Text>
        <Row icon="shield-checkmark-outline" title="사업자 등록" sub="사업자라면 투어를 등록할 때 사업자 표시를 켜 주세요" onPress={() => router.push('/tour/new')} />
        <Row icon="albums-outline" title="내 투어 관리" sub="등록한 투어와 받은 신청을 프로필에서 확인해요" onPress={() => router.navigate('/profile')} />
        <Row icon="trophy-outline" title="랭킹" sub="인기도 순위를 확인해요" onPress={() => router.push('/ranking')} />
        <Row icon="map-outline" title="지역 지도" sub="지역별로 둘러보기" onPress={() => router.push('/regions')} />
        <Row icon="sparkles-outline" title="AI 도우미" sub="매칭, 번역, 계획서 정리, 안전 감지" onPress={() => router.push('/ai')} />

        <Text style={s.h2}>앱 설정</Text>
        <Row icon="notifications-outline" title="푸시 알림" right={<Switch value={prefs.push} onValueChange={(v) => setPref('push', v)} />} />
        <Row icon="moon-outline" title="야간 알림 받지 않기" right={<Switch value={prefs.quietNight} onValueChange={(v) => setPref('quietNight', v)} />} />
        <LangPicker />
        <Row icon="card-outline" title="결제 수단" sub="등록된 카드가 없어요" />
        <Row icon="headset-outline" title="고객센터" sub="평일 09:00 – 19:00" />

        {user ? (
          <Pressable style={s.out} onPress={() => (logout(), router.back())} accessibilityRole="button"><Text style={s.outText}>로그아웃</Text></Pressable>
        ) : (
          <Pressable style={s.in} onPress={() => router.push('/login')} accessibilityRole="button"><Text style={s.inText}>로그인</Text></Pressable>
        )}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  h2: { fontSize: 15, fontWeight: '800', color: C.sub, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, paddingVertical: 10 },
  title: { fontSize: 16, fontWeight: '800', color: C.text },
  sub: { fontSize: 13, color: C.sub },
  out: { minHeight: 52, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  outText: { fontSize: 17, fontWeight: '800', color: C.warn },
  in: { minHeight: 52, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  inText: { fontSize: 17, fontWeight: '800', color: '#fff' },
});
