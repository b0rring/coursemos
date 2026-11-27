import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { organizePlan, planText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { addTour } from '../../lib/data';
import { C, PAGE } from '../../lib/theme';

function Field(p: { label: string; value: string; set: (v: string) => void; multi?: boolean; num?: boolean; ph?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.label}>{p.label}</Text>
      <TextInput
        style={[s.input, p.multi && { minHeight: 140, textAlignVertical: 'top' }]}
        value={p.value}
        onChangeText={p.set}
        multiline={p.multi}
        keyboardType={p.num ? 'number-pad' : 'default'}
        placeholder={p.ph}
      />
    </View>
  );
}

export default function NewTour() {
  const router = useRouter();
  const { user } = useAuth();
  const [photo, setPhoto] = useState('');
  const [title, setTitle] = useState('');
  const [region, setRegion] = useState('');
  const [price, setPrice] = useState('');
  const [days, setDays] = useState('당일');
  const [cap, setCap] = useState('4');
  const [plan, setPlan] = useState('');
  const [biz, setBiz] = useState(false);
  const [bizNo, setBizNo] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!r.canceled) setPhoto(r.assets[0].uri);
  };

  const tidy = async () => {
    setErr('');
    setBusy(true);
    try {
      setPlan(planText(await organizePlan(title, plan)));
    } catch (e) {
      setErr(e instanceof Error ? e.message : '정리하지 못했어요');
    }
    setBusy(false);
  };

  const submit = () => {
    const p = Number(price), c = Number(cap);
    if (!title.trim() || !region.trim() || !plan.trim()) return setErr('제목, 지역, 일정을 적어 주세요');
    if (price === '' || !(p >= 0) || !(c >= 1)) return setErr('금액과 인원을 숫자로 적어 주세요');
    if (biz && !/^\d{3}-?\d{2}-?\d{5}$/.test(bizNo.trim())) return setErr('사업자는 사업자등록번호(10자리)를 적어야 해요');
    const id = addTour({ title: title.trim(), region: region.trim(), price: p, days: days.trim() || '당일', capacity: c, plan: plan.trim(), business: biz, photo: photo || undefined, host: user?.name ?? '', hostEmail: user?.email });
    router.replace({ pathname: '/tour/[id]', params: { id } });
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '투어 등록', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Pressable style={s.photo} onPress={pick} accessibilityRole="button" accessibilityLabel="대표 사진 고르기">
          {photo ? <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} /> : <Text style={s.hint}>대표 사진 고르기</Text>}
        </Pressable>
        <Field label="투어 이름" value={title} set={setTitle} ph="예: 현지인과 걷는 골목 산책" />
        <Field label="지역" value={region} set={setRegion} ph="예: 전주" />
        <Field label="1인 금액 (원)" value={price} set={setPrice} num />
        <Field label="기간" value={days} set={setDays} ph="당일, 1박 2일" />
        <Field label="최대 인원" value={cap} set={setCap} num />
        <Field label="투어 일정과 구성" value={plan} set={setPlan} multi ph="시간대별로 적어 주세요" />
        <Pressable style={[s.ai, (busy || !plan.trim()) && { opacity: 0.5 }]} disabled={busy || !plan.trim()} onPress={tidy} accessibilityRole="button">
          <Text style={s.aiText}>{busy ? 'AI가 정리하고 있어요' : 'AI로 일정 정리하기'}</Text>
        </Pressable>
        <View style={s.bizRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.label}>사업자예요</Text>
            <Text style={s.hint}>사업자는 사업자 마크를 달고 등록해야 해요</Text>
          </View>
          <Switch value={biz} onValueChange={setBiz} />
        </View>
        {biz && <Field label="사업자등록번호" value={bizNo} set={setBizNo} num ph="000-00-00000" />}
        {!!err && <Text style={s.err}>{err}</Text>}
        <Pressable style={s.go} onPress={submit} accessibilityRole="button"><Text style={s.goText}>등록하기</Text></Pressable>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  label: { fontSize: 16, fontWeight: '800', color: C.text },
  hint: { fontSize: 14, color: C.sub },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16 },
  bizRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  photo: { height: 160, borderRadius: 14, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ai: { minHeight: 48, borderRadius: 12, backgroundColor: '#EFE9FD', alignItems: 'center', justifyContent: 'center' },
  aiText: { fontSize: 16, fontWeight: '800', color: '#5B3FD0' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
