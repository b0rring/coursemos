import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { checkSignup, signup } from '../lib/auth';
import { C, PAGE } from '../lib/theme';

export default function Signup() {
  const router = useRouter();
  const [f, setF] = useState({ name: '', email: '', phone: '', birth: '', pw: '' });
  const [agreed, setAgreed] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });

  const go = async () => {
    const bad = checkSignup(f, agreed);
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
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: PAGE, gap: 14 }} keyboardShouldPersistTaps="handled">
          <Text style={s.note}>안전한 투어를 위해 가입할 때 실제 정보를 받아요. 다른 사용자에게는 이름만 보여요.</Text>
          <TextInput style={s.input} placeholder="이름 (실명)" autoComplete="name" value={f.name} onChangeText={up('name')} />
          <TextInput style={s.input} placeholder="이메일" autoCapitalize="none" keyboardType="email-address" autoComplete="email" value={f.email} onChangeText={up('email')} />
          <TextInput style={s.input} placeholder="휴대폰 번호 (010-1234-5678)" keyboardType="phone-pad" autoComplete="tel" value={f.phone} onChangeText={up('phone')} />
          <TextInput style={s.input} placeholder="생년월일 8자리 (19900101)" keyboardType="number-pad" maxLength={10} value={f.birth} onChangeText={up('birth')} />
          <TextInput style={s.input} placeholder="비밀번호 (글자와 숫자 8자 이상)" secureTextEntry autoComplete="new-password" value={f.pw} onChangeText={up('pw')} />
          <View style={s.row}>
            <Text style={s.agree}>이용 약관과 개인정보 수집에 동의해요</Text>
            <Switch value={agreed} onValueChange={setAgreed} />
          </View>
          {!!err && <Text style={s.err}>{err}</Text>}
          <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={go} accessibilityRole="button"><Text style={s.goText}>가입하기</Text></Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const s = StyleSheet.create({
  note: { fontSize: 15, color: C.sub, lineHeight: 22 },
  input: { minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, fontSize: 17 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  agree: { flex: 1, fontSize: 16, color: C.text },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
