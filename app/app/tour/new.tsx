import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import BottomBar from '../../components/BottomBar';
import Btn from '../../components/Btn';
import Header from '../../components/Header';
import RouteMap, { Place, RouteMapHandle } from '../../components/RouteMap';
import { organizePlan, planText } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Stop, addTour, updateTour, useTours } from '../../lib/data';
import { myPos } from '../../lib/location';
import { photoUrl } from '../../lib/net';
import { C, PAGE } from '../../lib/theme';

const MAX = 10;
const DAYS = ['당일', '1박 2일', '2박 이상'];

function Field(p: { label: string; value: string; set: (v: string) => void; multi?: boolean; num?: boolean; ph?: string }) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{p.label}</Text>
      <TextInput
        style={[s.input, p.multi && { minHeight: 140, paddingTop: 12, textAlignVertical: 'top' }]}
        value={p.value}
        onChangeText={p.set}
        multiline={p.multi}
        keyboardType={p.num ? 'number-pad' : 'default'}
        placeholder={p.ph}
        placeholderTextColor={C.sub}
      />
    </View>
  );
}

export default function NewTour() {
  const router = useRouter();
  const { user } = useAuth();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const old = useTours().find((x) => x.id === edit); // 고치는 중이면 원래 투어
  const [photos, setPhotos] = useState<string[]>(old?.photos ?? []);
  const [title, setTitle] = useState(old?.title ?? '');
  const [region, setRegion] = useState(old?.region ?? '');
  const [price, setPrice] = useState(old ? String(old.price) : '');
  const [days, setDays] = useState(old?.days ?? '당일');
  const [cap, setCap] = useState(old ? String(old.capacity) : '4');
  const [plan, setPlan] = useState(old?.plan ?? '');
  const [biz, setBiz] = useState(old?.business ?? false);
  const [bizNo, setBizNo] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [stops, setStops] = useState<Stop[]>(old?.stops ?? []);
  const [place, setPlace] = useState('');
  const [day, setDay] = useState(() => (old?.date ? new Date(old.date + 'T00:00:00') : new Date(Date.now() + 86400000))); // 기본은 내일
  const [clock, setClock] = useState(() => (old?.time ? new Date(2000, 0, 1, Number(old.time.slice(0, 2)), Number(old.time.slice(3, 5))) : new Date(2000, 0, 1, 10, 0))); // 시간만 쓴다
  const map = useRef<RouteMapHandle>(null);
  const [found, setFound] = useState<Place[]>([]); // 장소 검색 결과 후보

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
    setFound([]);
    map.current?.search(place.trim());
  };

  const here = async () => {
    setErr('');
    try {
      const p = await myPos();
      map.current?.goTo(p.lat, p.lng);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '내 위치를 찾지 못했어요');
    }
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
      setErr('지금은 AI를 쓸 수 없어요. 적어 둔 글은 그대로 두었으니 시간표를 직접 작성해 주세요');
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
    if (!(old && old.date === date) && new Date(`${date}T${time}:00`).getTime() < Date.now()) return setErr('지난 날짜로는 등록할 수 없어요');
    if (price === '' || !(p >= 0) || !(c >= 1)) return setErr('금액과 인원을 숫자로 적어 주세요');
    if (biz && !old?.business && !/^\d{3}-?\d{2}-?\d{5}$/.test(bizNo.trim())) return setErr('사업자는 사업자등록번호(10자리)를 적어야 해요');
    setBusy(true);
    try {
      const data = { title: title.trim(), region: region.trim(), price: p, days, capacity: c, plan: plan.trim(), business: biz, photos, stops, weekdays: [day.getDay()], date, time };
      const id = old ? (await updateTour(old.id, data), old.id) : await addTour(data);
      router.replace({ pathname: '/tour/[id]', params: { id } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '등록하지 못했어요');
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={old ? '투어 수정' : '투어 등록'} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: PAGE, paddingBottom: 32, gap: 18 }} keyboardShouldPersistTaps="handled">
          <View style={s.row}>
            {photos.length < MAX && (
              <Pressable style={s.add} onPress={pick} accessibilityRole="button" accessibilityLabel="사진 고르기">
                <Ionicons name="images-outline" size={22} color={C.main} />
                <Text style={s.addText}>{photos.length} / {MAX}</Text>
              </Pressable>
            )}
            {photos.map((u, i) => (
              <View key={u + i}>
                <Image source={{ uri: photoUrl(u) }} style={s.thumb} />
                {i === 0 && <Text style={s.first}>대표</Text>}
                <Pressable style={s.del} onPress={() => setPhotos(photos.filter((_, n) => n !== i))} accessibilityRole="button" accessibilityLabel="사진 빼기">
                  <Ionicons name="close" size={14} color="#fff" />
                </Pressable>
              </View>
            ))}
          </View>
          <Field label="제목" value={title} set={setTitle} ph="예: 현지인과 걷는 골목 산책" />
          <View style={s.grid}>
            <View style={s.half}><Field label="지역" value={region} set={setRegion} ph="예: 서울 종로구" /></View>
            <View style={s.half}><Field label="투어 1회 금액 (원)" value={price} set={setPrice} num ph="24000" /></View>
            <View style={s.half}>
              <Text style={s.label}>날짜</Text>
              <View style={s.pick}><DateTimePicker value={day} mode="date" display="compact" minimumDate={new Date()} onChange={(_, d) => d && setDay(d)} locale="ko-KR" /></View>
            </View>
            <View style={s.half}>
              <Text style={s.label}>시작 시간</Text>
              <View style={s.pick}><DateTimePicker value={clock} mode="time" display="compact" minuteInterval={5} onChange={(_, d) => d && setClock(d)} locale="ko-KR" /></View>
            </View>
            <View style={s.half}><Field label="최대 인원" value={cap} set={setCap} num /></View>
          </View>
          <View style={s.field}>
            <Text style={s.label}>기간</Text>
            <View style={s.row}>
              {DAYS.map((d) => (
                <Pressable key={d} style={[s.chip, days === d && s.chipOn]} onPress={() => setDays(d)} accessibilityRole="button" accessibilityState={{ selected: days === d }}>
                  <Text style={[s.chipText, days === d && { color: '#fff' }]}>{d}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={s.card}>
            <View style={s.cardHead}>
              <Text style={s.cardTitle}>계획서</Text>
              <Pressable style={[s.ai, (busy || !plan.trim()) && { opacity: 0.5 }]} disabled={busy || !plan.trim()} onPress={tidy} accessibilityRole="button">
                <Ionicons name="sparkles-outline" size={15} color={C.mainDeep} />
                <Text style={s.aiText}>{busy ? '정리하는 중' : 'AI로 시간표 정리'}</Text>
              </Pressable>
            </View>
            <TextInput style={[s.input, { minHeight: 130, paddingTop: 12, textAlignVertical: 'top' }]} value={plan} onChangeText={setPlan} multiline placeholder="시간대별로 적어 주세요. 예: 2시 안국역에서 만나서 북촌 뒷골목 걷고..." placeholderTextColor={C.sub} />
          </View>

          <View style={s.card}>
            <View style={s.cardHead}><Text style={s.cardTitle}>코스 지도</Text><Text style={s.count}>{stops.length}곳</Text></View>
            <Text style={s.hint}>지도를 눌러 장소를 찍으면 순서대로 이어져요</Text>
            <View style={s.row}>
              <TextInput style={[s.input, { flex: 1 }]} placeholder="장소 이름이나 주소로 찾기" placeholderTextColor={C.sub} value={place} onChangeText={setPlace} onSubmitEditing={find} returnKeyType="search" />
              <Pressable style={s.findBtn} onPress={find} accessibilityRole="button"><Text style={s.findText}>찾기</Text></Pressable>
              <Pressable style={[s.findBtn, { backgroundColor: C.mainSoft }]} onPress={here} accessibilityRole="button" accessibilityLabel="내 위치로 이동"><Ionicons name="locate" size={20} color={C.main} /></Pressable>
            </View>
            {found.length > 0 && (
              <View style={s.results}>
                <Text style={s.hint}>"{place}" 검색 결과 {found.length}곳, 눌러서 코스에 더해요</Text>
                {found.map((f, i) => (
                  <Pressable key={i} style={s.result} onPress={() => { addStop(f.lat, f.lng, f.name); setFound([]); setPlace(''); }} accessibilityRole="button">
                    <Ionicons name="location-outline" size={18} color={C.main} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultName} numberOfLines={1}>{f.name}</Text>
                      <Text style={s.resultAddr} numberOfLines={1}>{f.address}</Text>
                    </View>
                    <Ionicons name="add-circle" size={22} color={C.main} />
                  </Pressable>
                ))}
              </View>
            )}
            <RouteMap ref={map} stops={stops} onAdd={addStop} onResults={(items) => { setFound(items); map.current?.goTo(items[0].lat, items[0].lng); }} onNotFound={() => setErr('그 장소를 찾지 못했어요. 지도를 눌러 직접 찍어 주세요')} height={260} />
            {stops.map((st, i) => (
              <View key={i} style={s.stopRow}>
                <View style={s.num}><Text style={s.numText}>{i + 1}</Text></View>
                <TextInput style={[s.input, { flex: 1 }]} value={st.name} onChangeText={(v) => setStops(stops.map((x, n) => (n === i ? { ...x, name: v } : x)))} />
                <Pressable onPress={() => move(i, -1)} hitSlop={6} accessibilityLabel="위로"><Ionicons name="chevron-up" size={22} color={i === 0 ? C.field : C.sub} /></Pressable>
                <Pressable onPress={() => move(i, 1)} hitSlop={6} accessibilityLabel="아래로"><Ionicons name="chevron-down" size={22} color={i === stops.length - 1 ? C.field : C.sub} /></Pressable>
                <Pressable onPress={() => setStops(stops.filter((_, n) => n !== i))} hitSlop={6} accessibilityLabel="장소 지우기"><Ionicons name="trash-outline" size={22} color={C.warn} /></Pressable>
              </View>
            ))}
          </View>

          <View style={[s.card, { flexDirection: 'row', alignItems: 'center', gap: 12 }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.cardTitle}>사업자로 등록</Text>
              <Text style={s.hint}>인증하면 투어 카드에 사업자 표시가 붙어요</Text>
            </View>
            <Switch value={biz} onValueChange={setBiz} trackColor={{ true: C.biz }} />
          </View>
          {biz && <Field label="사업자등록번호" value={bizNo} set={setBizNo} num ph="000-00-00000" />}
          {!!err && <Text style={s.err}>{err}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
      <BottomBar>
        <Btn label={busy ? '저장 중' : old ? '수정 저장' : '투어 올리기'} disabled={busy} onPress={submit} />
      </BottomBar>
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  add: { width: 76, height: 76, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9BCE6', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 2 },
  addText: { fontSize: 12, fontWeight: '800', color: C.main },
  thumb: { width: 76, height: 76, borderRadius: 14 },
  first: { position: 'absolute', left: 6, bottom: 6, fontSize: 11, fontWeight: '800', color: '#fff', backgroundColor: C.ink, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  del: { position: 'absolute', right: -6, top: -6, width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#fff', backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, rowGap: 18 },
  half: { width: '48%', gap: 6 },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '800', color: C.text },
  input: { minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', paddingHorizontal: 14, fontSize: 15, color: C.text },
  pick: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center', alignItems: 'flex-start', paddingLeft: 6 },
  chip: { height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  chipOn: { backgroundColor: C.main, borderColor: C.main },
  chipText: { fontSize: 14, fontWeight: '700', color: C.body },
  card: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 16, gap: 10 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontSize: 15, fontWeight: '900', color: C.text },
  count: { fontSize: 14, fontWeight: '700', color: C.sub },
  ai: { height: 36, paddingHorizontal: 12, borderRadius: 10, backgroundColor: C.mainSoft, flexDirection: 'row', alignItems: 'center', gap: 4 },
  aiText: { fontSize: 13, fontWeight: '800', color: C.mainDeep },
  hint: { fontSize: 13, color: C.sub },
  findBtn: { height: 50, borderRadius: 12, backgroundColor: C.main, paddingHorizontal: 16, justifyContent: 'center' },
  findText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  results: { gap: 4, borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 8, backgroundColor: C.bg },
  result: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, paddingHorizontal: 6 },
  resultName: { fontSize: 14, fontWeight: '800', color: C.text },
  resultAddr: { fontSize: 12, color: C.sub },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  num: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  numText: { color: '#fff', fontSize: 14, fontWeight: '900' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
});
