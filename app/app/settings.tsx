import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import Header from '../components/Header';
import { logout, useAuth } from '../lib/auth';
import { setShareLast } from '../lib/lastpos';
import { go } from '../lib/nav';
import { usePeople } from '../lib/people';
import { setPref, usePrefs } from '../lib/prefs';
import { C, PAGE } from '../lib/theme';

function Row({ title, onPress, first }: { title: string; onPress: () => void; first?: boolean }) {
  return (
    <Pressable style={[s.row, !first && s.line]} onPress={onPress} accessibilityRole="button">
      <Text style={s.rowText}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color={C.sub} />
    </Pressable>
  );
}

// 설정: 내 정보, 호스트 메뉴, 앱 설정, 더 보기, 로그아웃
export default function Settings() {
  const router = useRouter();
  const { user } = useAuth();
  const me = usePeople().find((p) => p.key === user?.id);
  const prefs = usePrefs();
  const [locErr, setLocErr] = useState('');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="설정" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        {!!user && (
          <View style={s.me}>
            <Avatar uri={me?.avatar} name={user.name} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={s.meName}>{user.name}</Text>
              <Text style={s.meMail}>{user.email}</Text>
            </View>
            <Pressable style={s.edit} onPress={() => router.navigate('/profile')} accessibilityRole="button"><Text style={s.editText}>프로필 수정</Text></Pressable>
          </View>
        )}
        <Text style={s.h2}>호스트</Text>
        <View style={s.box}>
          <Row first title="내 투어 관리" onPress={() => router.navigate('/profile')} />
          <Row title="사업자 등록" onPress={() => go(router, '/tour/new')} />
        </View>
        <Text style={s.h2}>앱 설정</Text>
        <View style={s.box}>
          <View style={s.row}>
            <Text style={s.rowText}>앱 안 알림 보이기</Text>
            <Switch value={prefs.push} onValueChange={(v) => setPref('push', v)} trackColor={{ true: C.main }} />
          </View>
          {!!user && (
            <View style={[s.row, s.line, { paddingVertical: 12 }]}>
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={s.rowText}>마지막 위치 저장</Text>
                <Text style={s.sub}>앱을 쓰는 동안 내 위치를 따라가며 한 건만 저장해요. 다른 사람에게는 보이지 않고, 끄면 바로 지워져요</Text>
                {!!locErr && <Text style={[s.sub, { color: C.warn }]}>{locErr}</Text>}
              </View>
              <Switch value={prefs.shareLast} trackColor={{ true: C.main }} onValueChange={(v) => { setLocErr(''); setShareLast(v).catch((e) => setLocErr(e instanceof Error ? e.message : '저장하지 못했어요')); }} />
            </View>
          )}
        </View>
        <Text style={s.h2}>더 보기</Text>
        <View style={s.box}>
          <Row first title="AI 도우미" onPress={() => go(router, '/ai')} />
          <Row title="랭킹" onPress={() => go(router, '/ranking')} />
          <Row title="포스트" onPress={() => go(router, '/posts')} />
        </View>
        {user ? (
          <Pressable style={s.out} onPress={() => (logout(), router.replace('/'))} accessibilityRole="button"><Text style={s.outText}>로그아웃</Text></Pressable>
        ) : (
          <Pressable style={[s.out, { backgroundColor: C.main, borderColor: C.main }]} onPress={() => go(router, '/login')} accessibilityRole="button"><Text style={[s.outText, { color: '#fff' }]}>로그인</Text></Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  me: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: PAGE, marginTop: 16, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingVertical: 14, paddingHorizontal: 16 },
  meName: { fontSize: 16, fontWeight: '900', color: C.text },
  meMail: { fontSize: 13, color: C.sub },
  edit: { minHeight: 44, justifyContent: 'center' },
  editText: { fontSize: 14, fontWeight: '800', color: C.main },
  h2: { fontSize: 13, fontWeight: '800', color: C.sub, marginHorizontal: PAGE, marginTop: 22, marginBottom: 8 },
  box: { marginHorizontal: PAGE, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  row: { minHeight: 54, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16 },
  line: { borderTopWidth: 1, borderTopColor: C.rule },
  sub: { fontSize: 12, lineHeight: 18, color: C.sub, marginTop: 2 },
  rowText: { fontSize: 16, fontWeight: '700', color: C.text },
  out: { marginHorizontal: PAGE, marginTop: 26, height: 52, borderRadius: 14, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  outText: { fontSize: 16, fontWeight: '800', color: C.warn },
});
