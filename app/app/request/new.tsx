import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import BottomBar from '../../components/BottomBar';
import Btn from '../../components/Btn';
import Header from '../../components/Header';
import { useAuth } from '../../lib/auth';
import { censor } from '../../lib/censor';
import { addRequest } from '../../lib/requests';
import { C, PAGE } from '../../lib/theme';

const MAX = 5;
const DAYS =['당일', '1박 2일', '2박 이상'];

// 코스 구인글 쓰기: 낯선 지역에 가는 여행자가 "이런 코스를 알려 주세요"를 올린다
export default function NewRequest() {
  const router = useRouter();
  const { user } = useAuth();
  const [title, setTitle] = useState('');
  const [region, setRegion] = useState('');
  const [body, setBody] = useState('');
  const [days, setDays] = useState('당일');
  const [people, setPeople] = useState('2');
  const [budget, setBudget] = useState('');
  const [hasDate, setHasDate] = useState(true);
  const [day, setDay] = useState(() => new Date(Date.now() + 7 * 86400000));
  const [hasTime, setHasTime] = useState(false);
  const [from, setFrom] = useState(() => new Date(2026, 0, 1, 10, 0));
  const [to, setTo] = useState(() => new Date(2026, 0, 1, 18, 0));
  const [photos, setPhotos] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: MAX - photos.length });
    if (!r.canceled) setPhotos([...photos, ...r.assets.map((a) => a.uri)].slice(0, MAX));
  };

  const submit = async () => {
    if (!user) return router.replace('/login');
    if (!title.trim() || !region.trim() || !body.trim()) return setErr('제목, 지역, 원하는 코스를 적어 주세요');
    const bad = censor(title) || censor(body);
    if (bad) return setErr(bad);
    const n = Number(people), b = budget ? Number(budget) : 0;
    if (!(n >= 1) || !(b >= 0)) return setErr('인원과 예산은 숫자로 적어 주세요');
    const pad = (x: number) => String(x).padStart(2, '0');
    const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
    if (hasTime && hm(to) <= hm(from)) return setErr('끝나는 시간이 시작 시간보다 늦어야 해요');
    setBusy(true);
    try {
      const id = await addRequest({ title: title.trim(), region: region.trim(), body: body.trim(), days, people: n, budget: b, date: hasDate ? `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}` : '', timeFrom: hasTime ? hm(from) : '', timeTo: hasTime ? hm(to) : '', photos });
      router.replace({ pathname: '/request/[id]', params: { id } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '올리지 못했어요');
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="코스 구인글" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ padding: PAGE, paddingBottom: 32, gap: 18 }} keyboardShouldPersistTaps="handled">
          <Text style={s.lead}>처음 가는 동네에서 어떤 코스를 걷고 싶은지 적으면, 진행자들이 제안을 보내 줘요.</Text>
          <View style={s.field}>
            <Text style={s.label}>제목</Text>
            <TextInput style={s.input} value={title} onChangeText={setTitle} placeholder="예: 부산 처음 가요, 현지 맛집 코스 추천해 주세요" placeholderTextColor={C.sub} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>가고 싶은 지역</Text>
            <TextInput style={s.input} value={region} onChangeText={setRegion} placeholder="예: 부산 해운대" placeholderTextColor={C.sub} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>원하는 코스</Text>
            <TextInput style={[s.input, { minHeight: 130, paddingTop: 12, textAlignVertical: 'top' }]} value={body} onChangeText={setBody} multiline placeholder="좋아하는 것, 못 먹는 음식, 걷는 속도, 꼭 가고 싶은 곳을 적어 주세요" placeholderTextColor={C.sub} />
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
          <View style={s.row2}>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.label}>인원</Text>
              <TextInput style={s.input} value={people} onChangeText={setPeople} keyboardType="number-pad" />
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <Text style={s.label}>1인 예산 (원)</Text>
              <TextInput style={s.input} value={budget} onChangeText={setBudget} keyboardType="number-pad" placeholder="비우면 상관없음" placeholderTextColor={C.sub} />
            </View>
          </View>
          <View style={s.dateBox}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>여행 날짜</Text>
              <Text style={s.hint}>{hasDate ? '대략적인 시작일이에요' : '날짜는 아직 안 정했어요'}</Text>
            </View>
            {hasDate && <DateTimePicker value={day} mode="date" display="compact" minimumDate={new Date()} onChange={(_, d) => d && setDay(d)} locale="ko-KR" />}
            <Switch value={hasDate} onValueChange={setHasDate} trackColor={{ true: C.main }} />
          </View>
          <View style={s.dateBox}>
            <View style={{ flex: 1 }}>
              <Text style={s.label}>시간대</Text>
              <Text style={s.hint}>{hasTime ? '이 시간 안에 걷고 싶어요' : '시간은 상관없어요'}</Text>
            </View>
            {hasTime && (
              <>
                <DateTimePicker value={from} mode="time" display="compact" onChange={(_, d) => d && setFrom(d)} locale="ko-KR" />
                <Text style={s.hint}>~</Text>
                <DateTimePicker value={to} mode="time" display="compact" onChange={(_, d) => d && setTo(d)} locale="ko-KR" />
              </>
            )}
            <Switch value={hasTime} onValueChange={setHasTime} trackColor={{ true: C.main }} />
          </View>
          <View style={s.field}>
            <Text style={s.label}>사진 (선택)</Text>
            <Text style={s.hint}>가고 싶은 곳이나 참고할 사진을 올려 주세요</Text>
            <View style={s.row}>
              {photos.length < MAX && (
                <Pressable style={s.add} onPress={pick} accessibilityRole="button" accessibilityLabel="사진 고르기">
                  <Ionicons name="images-outline" size={22} color={C.main} />
                  <Text style={s.addText}>{photos.length} / {MAX}</Text>
                </Pressable>
              )}
              {photos.map((u, i) => (
                <View key={u + i}>
                  <Image source={{ uri: u }} style={s.thumb} />
                  <Pressable style={s.del} onPress={() => setPhotos(photos.filter((_, n) => n !== i))} accessibilityRole="button" accessibilityLabel="사진 빼기">
                    <Ionicons name="close" size={14} color="#fff" />
                  </Pressable>
                </View>
              ))}
            </View>
          </View>
          {!!err && <Text style={s.err}>{err}</Text>}
        </ScrollView>
      </KeyboardAvoidingView>
      <BottomBar>
        <Btn label={busy ? '올리는 중' : '구인글 올리기'} disabled={busy} onPress={submit} />
      </BottomBar>
    </View>
  );
}

const s = StyleSheet.create({
  lead: { fontSize: 14, lineHeight: 21, color: C.sub },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '800', color: C.text },
  hint: { fontSize: 13, color: C.sub },
  input: { minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', paddingHorizontal: 14, fontSize: 15, color: C.text },
  row: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  row2: { flexDirection: 'row', gap: 10 },
  chip: { height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  chipOn: { backgroundColor: C.main, borderColor: C.main },
  chipText: { fontSize: 14, fontWeight: '700', color: C.body },
  dateBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14 },
  add: { width: 72, height: 72, borderRadius: 12, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 2 },
  addText: { fontSize: 12, fontWeight: '700', color: C.sub },
  thumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: C.soft2 },
  del: { position: 'absolute', top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
});
