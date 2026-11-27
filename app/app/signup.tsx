import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { checkSignup, signup } from '../lib/auth';
import { C, PAGE } from '../lib/theme';

export default function Signup() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', pw: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const go = async () => {
    const bad = checkSignup(f);
    if (bad) return setErr(bad);
    setBusy(true);
    const e = await signup(f);
    setBusy(false);
    if (e) setErr(e);
    else router.back();
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '가입', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ flex: 1, backgroundColor: C.bg }} contentInsetAdjustmentBehavior="automatic" automaticallyAdjustKeyboardInsets contentContainerStyle={{ padding: PAGE, gap: 14 }} keyboardShouldPersistTaps="handled">
        <TextInput style={s.input} placeholder="이름" autoComplete="name" value={f.name} onChangeText={up('name')} />
        <TextInput style={s.input} placeholder="이메일" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={f.email} onChangeText={up('email')} />
        <TextInput style={s.input} placeholder="비밀번호 (4자 이상)" secureTextEntry autoComplete="new-password" value={f.pw} onChangeText={up('pw')} onSubmitEditing={go} />
        {!!err && <Text style={s.err}>{err}</Text>}
        <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={go} accessibilityRole="button"><Text style={s.goText}>가입하기</Text></Pressable>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  input: { minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontSize: 17 },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
