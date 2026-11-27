import { Link, Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { login } from '../lib/auth';
import { C, PAGE } from '../lib/theme';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async () => {
    setBusy(true);
    const e = await login(email, pw);
    setBusy(false);
    if (e) setErr(e);
    else router.back();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={{ headerShown: true, title: '로그인', headerBackTitle: '뒤로' }} />
      <ScrollView contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <Text style={s.h1}>코스모스</Text>
        <Text style={s.sub}>동네 사람이 직접 여는 가벼운 투어</Text>
        <TextInput style={s.input} placeholder="이메일" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
        <TextInput style={s.input} placeholder="비밀번호" secureTextEntry autoComplete="password" value={pw} onChangeText={setPw} onSubmitEditing={go} />
        {!!err && <Text style={s.err}>{err}</Text>}
        <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={go} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
        <Link href="/signup" asChild>
          <Pressable style={s.link} accessibilityRole="button"><Text style={s.linkText}>처음이세요? 가입하기</Text></Pressable>
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export const s = StyleSheet.create({
  page: { padding: PAGE, paddingTop: 32, gap: 14 },
  h1: { fontSize: 34, fontWeight: '900', color: C.text },
  sub: { fontSize: 16, color: C.sub, marginBottom: 16 },
  input: { minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontSize: 17 },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
  link: { alignSelf: 'center', minHeight: 48, justifyContent: 'center' },
  linkText: { fontSize: 16, fontWeight: '700', color: C.main },
});
