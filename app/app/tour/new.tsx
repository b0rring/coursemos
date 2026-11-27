import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import RouteMap, { RouteMapHandle } from '../../components/RouteMap';
import { organizePlan, planText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Stop, addTour } from '../../lib/data';
import { C, PAGE } from '../../lib/theme';

const MAX = 10;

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
  const [photos, setPhotos] = useState<string[]>([]);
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
  const [stops, setStops] = useState<Stop[]>([]);
  const [place, setPlace] = useState('');
  const [day, setDay] = useState(() => new Date(Date.now() + 86400000)); // 기본은 내일
  const [clock, setClock] = useState(() => new Date(2000, 0, 1, 10, 0)); // 시간만 쓴다
  const map = useRef<RouteMapHandle>(null);

  const addStop = (lat: number, lng: number, name?: string) => setStops((cur) => [...cur, { lat, lng, name: name || `장소 ${cur.length + 1}` }]);
  const move = (i: number, d: number) =>
    setStops((cur) => {
      const j = i + d;
      if (j < 0 || j >= cur.length) return cur;
      const next = [...cur];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  // 카카오 장소검색으로 찾으면 지도가 알려 줘서 핀이 더해진다 (RouteMap의 onAdd)
  const find = () => {
    if (!place.trim()) return;
    setErr('');
    map.current?.search(place.trim());
    setPlace('');
  };

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: MAX - photos.length });
    if (!r.canceled) setPhotos([...photos, ...r.assets.map((a) => a.uri)].slice(0, MAX));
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

  const submit = async () => {
    if (!user) return router.replace('/login');
    const p = Number(price), c = Number(cap);
    const pad = (n: number) => String(n).padStart(2, '0');
    const date = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    const time = `${pad(clock.getHours())}:${pad(clock.getMinutes())}`;
    if (!photos.length) return setErr('사진을 한 장 이상 골라 주세요');
    if (!title.trim() || !region.trim() || !plan.trim()) return setErr('제목, 지역, 일정을 적어 주세요');
    if (new Date(`${date}T${time}:00`).getTime() < Date.now()) return setErr('지난 날짜로는 등록할 수 없어요');
    if (price === '' || !(p >= 0) || !(c >= 1)) return setErr('금액과 인원을 숫자로 적어 주세요');
    if (biz && !/^\d{3}-?\d{2}-?\d{5}$/.test(bizNo.trim())) return setErr('사업자는 사업자등록번호(10자리)를 적어야 해요');
    setBusy(true);
    try {
      const id = await addTour({ title: title.trim(), region: region.trim(), price: p, days: days.trim() || '당일', capacity: c, plan: plan.trim(), business: biz, photos, stops, weekdays: [day.getDay()], date, time });
      router.replace({ pathname: '/tour/[id]', params: { id } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '등록하지 못했어요');
    }
    setBusy(false);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '투어 등록', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 16 }} keyboardShouldPersistTaps="handled">
        <View style={s.row}>
          {photos.map((u, i) => (
            <View key={u + i}>
              <Image source={{ uri: u }} style={s.thumb} />
              <Pressable style={s.del} onPress={() => setPhotos(photos.filter((_, n) => n !== i))} hitSlop={6} accessibilityRole="button" accessibilityLabel="사진 빼기">
                <Ionicons name="close" size={16} color="#fff" />
              </Pressable>
            </View>
          ))}
          {photos.length < MAX && (
            <Pressable style={[s.thumb, s.add]} onPress={pick} accessibilityRole="button" accessibilityLabel="사진 고르기">
              <Ionicons name="images-outline" size={26} color={C.sub} />
              <Text style={s.hint}>{photos.length}/{MAX}</Text>
            </Pressable>
          )}
        </View>
        <Field label={'투어 이름'} value={title} set={setTitle} ph="예: 현지인과 걷는 골목 산책" />
        <Field label="지역" value={region} set={setRegion} ph="예: 전주" />
        {(
          <View style={{ gap: 8 }}>
            <Text style={s.label}>코스 지도, {stops.length}곳</Text>
            <Text style={s.hint}>지도를 눌러 장소를 찍으면 순서대로 이어져요</Text>
            <View style={s.row}>
              <TextInput style={[s.input, { flex: 1 }]} placeholder="장소 이름이나 주소로 찾기" value={place} onChangeText={setPlace} onSubmitEditing={find} returnKeyType="search" />
              <Pressable style={s.findBtn} onPress={find} accessibilityRole="button"><Text style={s.findText}>찾기</Text></Pressable>
            </View>
            <RouteMap ref={map} stops={stops} onAdd={addStop} onNotFound={() => setErr('그 장소를 찾지 못했어요. 지도를 눌러 직접 찍어 주세요')} height={300} />
            {stops.map((st, i) => (
              <View key={i} style={s.stopRow}>
                <View style={s.num}><Text style={s.numText}>{i + 1}</Text></View>
                <TextInput style={[s.input, { flex: 1, minHeight: 44 }]} value={st.name} onChangeText={(v) => setStops(stops.map((x, n) => (n === i ? { ...x, name: v } : x)))} />
                <Pressable onPress={() => move(i, -1)} hitSlop={6} accessibilityLabel="위로"><Ionicons name="chevron-up" size={22} color={i === 0 ? C.line : C.sub} /></Pressable>
                <Pressable onPress={() => move(i, 1)} hitSlop={6} accessibilityLabel="아래로"><Ionicons name="chevron-down" size={22} color={i === stops.length - 1 ? C.line : C.sub} /></Pressable>
                <Pressable onPress={() => setStops(stops.filter((_, n) => n !== i))} hitSlop={6} accessibilityLabel="장소 지우기"><Ionicons name="trash-outline" size={22} color={C.warn} /></Pressable>
              </View>
            ))}
          </View>
        )}
        <Field label="1인 금액 (원)" value={price} set={setPrice} num />
        <Text style={s.hint}>가성비가 좋을수록 인기도가 빠르게 올라가요</Text>
        <View style={s.when}>
          <Text style={[s.label, { flex: 1 }]}>날짜와 시간</Text>
          <DateTimePicker value={day} mode="date" display="compact" minimumDate={new Date()} onChange={(_, d) => d && setDay(d)} locale="ko-KR" />
          <DateTimePicker value={clock} mode="time" display="compact" minuteInterval={5} onChange={(_, d) => d && setClock(d)} locale="ko-KR" />
        </View>
        <Field label="기간" value={days} set={setDays} ph="당일, 1박 2일" />
        <Field label="최대 인원" value={cap} set={setCap} num />
        <Field label={'투어 일정과 구성'} value={plan} set={setPlan} multi ph="시간대별로 적어 주세요" />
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
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 90, height: 90, borderRadius: 12 },
  add: { borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center' },
  del: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  findBtn: { minHeight: 48, borderRadius: 12, backgroundColor: C.main, paddingHorizontal: 16, justifyContent: 'center' },
  findText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontSize: 14, fontWeight: '900' },
  when: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 16, fontWeight: '800', color: C.text },
  hint: { fontSize: 14, color: C.sub },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16 },
  ai: { minHeight: 48, borderRadius: 12, backgroundColor: '#EFE9FD', alignItems: 'center', justifyContent: 'center' },
  aiText: { fontSize: 16, fontWeight: '800', color: '#5B3FD0' },
  bizRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
