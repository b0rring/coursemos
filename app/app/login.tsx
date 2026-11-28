import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Cosmos } from '../components/CosmosBadge';
import Header from '../components/Header';
import { login } from '../lib/auth';
import { go } from '../lib/nav';
import { C } from '../lib/theme';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    const e = await login(email, pw);
    setBusy(false);
    if (e) setErr(e);
    else router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header border={false} />
      <ScrollView automaticallyAdjustKeyboardInsets contentContainerStyle={s.page} keyboardShouldPersistTaps="handled">
        <View style={s.top}>
          <Cosmos petals={8} color={C.main} size={72} center="#FFD166" />
          <Text style={s.h1}>coursemos</Text>
          <Text style={s.sub}>동네 사람이 직접 여는 가벼운 투어</Text>
        </View>
        <View style={s.form}>
          <View style={s.field}>
            <Text style={s.label}>이메일</Text>
            <TextInput style={s.input} placeholder="이메일" placeholderTextColor={C.sub} autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>비밀번호</Text>
            <TextInput style={s.input} placeholder="비밀번호" placeholderTextColor={C.sub} secureTextEntry autoComplete="password" value={pw} onChangeText={setPw} onSubmitEditing={submit} />
          </View>
          {!!err && <Text style={s.err}>{err}</Text>}
          <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
          <Pressable style={s.link} onPress={() => go(router, '/signup')} accessibilityRole="button"><Text style={s.linkText}>처음이세요? 가입하기</Text></Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  page: { paddingHorizontal: 24, paddingBottom: 40 },
  top: { alignItems: 'center', gap: 10, paddingTop: 40 },
  h1: { fontSize: 30, fontWeight: '900', letterSpacing: -0.6, color: C.text, marginTop: 8 },
  sub: { fontSize: 15, color: C.sub },
  form: { paddingTop: 44, gap: 14 },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '800', color: C.text },
  input: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', paddingHorizontal: 14, fontSize: 15, color: C.text },
  err: { color: C.warn, fontSize: 14, fontWeight: '700' },
  go: { height: 54, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  goText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  link: { alignSelf: 'center', minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 15, fontWeight: '800', color: C.main },
});
