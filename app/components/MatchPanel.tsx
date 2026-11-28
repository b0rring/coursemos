import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import TourCard from './TourCard';
import { Pick, matchTours } from '../lib/api';
import { useTours } from '../lib/data';
import { C } from '../lib/theme';

const EXAMPLES = ['조용한 바다가 보이는 1박 2일, 10만원 이하', '혼자 가볍게 걷는 당일 투어', '여행 계획을 같이 짜 줄 사람'];

// AI 투어 매칭: 원하는 여행을 말로 적으면 어울리는 투어를 이유와 함께 보여 준다. initial이 있으면 그 글로 바로 찾는다.
export default function MatchPanel({ initial = '' }: { initial?: string }) {
  const tours = useTours();
  const [q, setQ] = useState(initial);
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (query = q) => {
    setErr('');
    setBusy(true);
    try {
      setPicks(await matchTours(query, tours.map((t) => ({ id: t.id, region: t.region, price: t.price, days: t.days, title: t.title, plan: t.plan }))));
    } catch (e) {
      setErr(e instanceof Error ? e.message : '추천하지 못했어요');
    }
    setBusy(false);
  };
  const first = useRef(true);
  useEffect(() => {
    if (first.current && initial.trim() && tours.length) (first.current = false, run(initial));
  }, [tours.length]);

  return (
    <View style={{ gap: 12 }}>
      <Text style={s.h2}>어떤 여행을 원하세요?</Text>
      <Text style={s.sub}>지역, 예산, 기간, 분위기를 적으면 등록된 투어 중에서 골라 드려요.</Text>
      <TextInput style={s.input} placeholder="예: 조용한 바다가 보이는 당일 코스, 3만원 이하" placeholderTextColor={C.sub} multiline value={q} onChangeText={setQ} />
      <View style={s.ex}>
        {EXAMPLES.map((e) => (
          <Pressable key={e} style={s.chip} onPress={() => (setQ(e), run(e))} accessibilityRole="button"><Text style={s.chipText}>{e}</Text></Pressable>
        ))}
      </View>
      <Pressable style={[s.go, (busy || !q.trim()) && { opacity: 0.5 }]} disabled={busy || !q.trim()} onPress={() => run()} accessibilityRole="button">
        <Ionicons name="sparkles-outline" size={20} color="#fff" />
        <Text style={s.goText}>{busy ? 'AI가 찾고 있어요' : picks ? '다시 추천받기' : '추천받기'}</Text>
      </Pressable>
      {!!err && <Text style={s.err}>{err}</Text>}
      {picks && !picks.length && <Text style={s.empty}>딱 맞는 투어를 찾지 못했어요. 조건을 조금 바꿔 보세요</Text>}
      {!!picks?.length && <Text style={s.count}>추천 투어 {picks.length}개</Text>}
      {picks?.map((p) => {
        const t = tours.find((x) => x.id === p.id);
        return t ? (
          <View key={p.id} style={{ gap: 6 }}>
            <TourCard t={t} thumb={72} />
            <View style={s.reason}><Ionicons name="sparkles-outline" size={16} color={C.main} style={{ marginTop: 2 }} /><Text style={s.reasonText}>{p.reason}</Text></View>
          </View>
        ) : null;
      })}
      {!!picks && <Text style={s.note}>결과는 참고용으로만 사용해 주세요.</Text>}
    </View>
  );
}

const s = StyleSheet.create({
  h2: { fontSize: 22, lineHeight: 30, fontWeight: '900', letterSpacing: -0.4, color: C.text },
  sub: { fontSize: 14, color: C.sub },
  input: { minHeight: 96, borderRadius: 16, borderWidth: 1.5, borderColor: C.chip, backgroundColor: C.card, padding: 14, fontSize: 15, lineHeight: 22, color: C.text, textAlignVertical: 'top' },
  ex: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { minHeight: 36, borderRadius: 18, borderWidth: 1, borderColor: C.field, backgroundColor: C.card, paddingHorizontal: 12, justifyContent: 'center' },
  chipText: { fontSize: 13, color: C.body },
  go: { flexDirection: 'row', gap: 6, height: 52, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  empty: { textAlign: 'center', color: C.sub, fontSize: 15, marginTop: 20 },
  count: { fontSize: 14, fontWeight: '800', color: C.sub, marginTop: 6 },
  reason: { flexDirection: 'row', gap: 8, backgroundColor: C.mainSoft, borderRadius: 12, padding: 10, paddingHorizontal: 12 },
  reasonText: { flex: 1, fontSize: 13, lineHeight: 19, color: '#3B2A8F', fontWeight: '700' },
  note: { fontSize: 12, color: C.sub },
});
