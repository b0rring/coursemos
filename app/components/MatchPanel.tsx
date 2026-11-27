import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import TourCard from './TourCard';
import { Pick, matchTours } from '../lib/api';
import { useTours } from '../lib/data';
import { C } from '../lib/theme';

const EXAMPLES = ['조용한 바다가 보이는 1박 2일, 10만원 이하', '혼자 가볍게 걷는 당일 투어', '여행 계획을 같이 짜 줄 사람'];

// AI 투어 매칭: 원하는 여행을 말로 적으면 어울리는 투어를 이유와 함께 보여 준다
export default function MatchPanel() {
  const tours = useTours();
  const [q, setQ] = useState('');
  const [picks, setPicks] = useState<Pick[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const run = async (query = q) => {
    setErr('');
    setBusy(true);
    try {
      setPicks(await matchTours(query, tours.map((t) => ({ id: t.id, type: t.type, region: t.region, price: t.price, days: t.days, title: t.title, plan: t.plan }))));
    } catch (e) {
      setErr(e instanceof Error ? e.message : '추천하지 못했어요');
    }
    setBusy(false);
  };

  return (
    <View style={{ gap: 14 }}>
        <TextInput style={s.input} placeholder="어떤 여행을 원하세요? 지역, 예산, 기간, 분위기를 적어 보세요" multiline value={q} onChangeText={setQ} />
        <View style={s.ex}>
          {EXAMPLES.map((e) => (
            <Pressable key={e} style={s.chip} onPress={() => (setQ(e), run(e))} accessibilityRole="button"><Text style={s.chipText}>{e}</Text></Pressable>
          ))}
        </View>
        <Pressable style={[s.go, (busy || !q.trim()) && { opacity: 0.5 }]} disabled={busy || !q.trim()} onPress={() => run()} accessibilityRole="button">
          <Ionicons name="sparkles" size={20} color="#fff" />
          <Text style={s.goText}>{busy ? 'AI가 찾고 있어요' : '추천받기'}</Text>
        </Pressable>
        {!!err && <Text style={s.err}>{err}</Text>}
        {picks && !picks.length && <Text style={s.empty}>딱 맞는 투어를 찾지 못했어요. 조건을 조금 바꿔 보세요</Text>}
        {picks?.map((p) => {
          const t = tours.find((x) => x.id === p.id);
          return t ? (
            <View key={p.id} style={{ gap: 6 }}>
              <View style={s.reason}><Ionicons name="sparkles" size={16} color="#5B3FD0" /><Text style={s.reasonText}>{p.reason}</Text></View>
              <TourCard t={t} />
            </View>
          ) : null;
        })}
    </View>
  );
}

const s = StyleSheet.create({
  input: { minHeight: 96, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 14, fontSize: 16, textAlignVertical: 'top' },
  ex: { gap: 8 },
  chip: { minHeight: 40, borderRadius: 20, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, justifyContent: 'center' },
  chipText: { fontSize: 14, color: C.text },
  go: { flexDirection: 'row', gap: 8, minHeight: 52, borderRadius: 14, backgroundColor: '#5B3FD0', alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  empty: { textAlign: 'center', color: C.sub, fontSize: 15, marginTop: 20 },
  reason: { flexDirection: 'row', gap: 6, backgroundColor: '#EFE9FD', borderRadius: 12, padding: 10 },
  reasonText: { flex: 1, fontSize: 14, lineHeight: 20, color: '#3B2A8F', fontWeight: '700' },
});
