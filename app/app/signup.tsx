import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Header from '../components/Header';
import { checkSignup, signup } from '../lib/auth';
import { C } from '../lib/theme';

export default function Signup() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', pw: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const submit = async () => {
    const bad = checkSignup(f);
    if (bad) return setErr(bad);
    setBusy(true);
    const e = await signup(f);
    setBusy(false);
    if (e) setErr(e);
    else router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header />
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>가입하기</Text>
        <Text style={s.sub}>여행자도 진행자도 같은 계정으로 시작해요</Text>
        <View style={s.field}><Text style={s.label}>이름</Text><TextInput style={s.input} placeholder="이름" placeholderTextColor={C.sub} autoComplete="name" value={f.name} onChangeText={up('name')} /></View>
        <View style={s.field}><Text style={s.label}>이메일</Text><TextInput style={s.input} placeholder="이메일" placeholderTextColor={C.sub} autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={f.email} onChangeText={up('email')} /></View>
        <View style={s.field}><Text style={s.label}>비밀번호</Text><TextInput style={s.input} placeholder="비밀번호 (4자 이상)" placeholderTextColor={C.sub} secureTextEntry autoComplete="new-password" value={f.pw} onChangeText={up('pw')} onSubmitEditing={submit} /></View>
        {!!err && <Text style={s.err}>{err}</Text>}
        <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit} accessibilityRole="button"><Text style={s.goText}>가입하기</Text></Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 40, gap: 14 },
  h1: { fontSize: 26, fontWeight: '900', letterSpacing: -0.5, color: C.text },
  sub: { fontSize: 15, color: C.sub, marginBottom: 8 },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '800', color: C.text },
  input: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', paddingHorizontal: 14, fontSize: 15, color: C.text },
  err: { color: C.warn, fontSize: 14, fontWeight: '700' },
  go: { height: 54, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  goText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
