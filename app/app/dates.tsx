import { Ionicons } from '@expo/vector-icons';
import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Chip from '../components/Chip';
import TourCard from '../components/TourCard';
import { useTours } from '../lib/data';
import { C, PAGE } from '../lib/theme';

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

// 그 달의 날짜 칸. 앞쪽은 1일의 요일만큼 비운다.
export function monthCells(year: number, month: number): (number | null)[] {
  const first = new Date(year, month, 1).getDay();
  const last = new Date(year, month + 1, 0).getDate();
  return [...Array(first).fill(null), ...Array.from({ length: last }, (_, i) => i + 1)];
}

// 날짜로 찾기: 달력에서 날짜를 고르면 그날 진행되는 투어만 보여 준다
export default function Dates() {
  const tours = useTours();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [sel, setSel] = useState<Date | null>(null);
  const [weekend, setWeekend] = useState(false);

  const shift = (d: number) => {
    const n = new Date(ym.y, ym.m + d, 1);
    setYm({ y: n.getFullYear(), m: n.getMonth() });
  };
  const result = weekend
    ? tours.filter((t) => t.weekdays.includes(0) || t.weekdays.includes(6))
    : sel
      ? tours.filter((t) => t.weekdays.includes(sel.getDay()))
      : [];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '날짜로 찾기', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 12 }}>
        <Text style={s.title}>언제 떠나시나요?</Text>
        <View style={s.row}>
          <Chip label="주말" on={weekend} onPress={() => (setWeekend(!weekend), setSel(null))} />
          <Chip label="초기화" onPress={() => (setWeekend(false), setSel(null))} />
        </View>
        <View style={s.cal}>
          <View style={s.nav}>
            <Pressable onPress={() => shift(-1)} hitSlop={10} accessibilityLabel="이전 달"><Ionicons name="chevron-back" size={24} color={C.text} /></Pressable>
            <Text style={s.month}>{ym.y}년 {ym.m + 1}월</Text>
            <Pressable onPress={() => shift(1)} hitSlop={10} accessibilityLabel="다음 달"><Ionicons name="chevron-forward" size={24} color={C.text} /></Pressable>
          </View>
          <View style={s.grid}>
            {DAYS.map((d, i) => <Text key={d} style={[s.dow, i === 0 && { color: C.warn }, i === 6 && { color: C.main }]}>{d}</Text>)}
            {monthCells(ym.y, ym.m).map((d, i) => {
              if (d === null) return <View key={'e' + i} style={s.cell} />;
              const date = new Date(ym.y, ym.m, d);
              const past = date < today;
              const on = !!sel && sel.getTime() === date.getTime();
              return (
                <Pressable key={d} style={s.cell} disabled={past} onPress={() => (setSel(date), setWeekend(false))} accessibilityRole="button">
                  <View style={[s.dot, on && s.dotOn]}><Text style={[s.num, past && { color: C.line }, on && { color: '#fff' }]}>{d}</Text></View>
                </Pressable>
              );
            })}
          </View>
        </View>
        {!sel && !weekend && <Text style={s.hint}>날짜를 고르면 그날 진행되는 투어만 모아서 보여드려요</Text>}
        {(sel || weekend) && <Text style={s.count}>{weekend ? '주말에 진행되는' : `${sel!.getMonth() + 1}월 ${sel!.getDate()}일(${DAYS[sel!.getDay()]})에 진행되는`} 투어 {result.length}개</Text>}
        {result.map((t) => <TourCard key={t.id} t={t} />)}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900', color: C.text },
  row: { flexDirection: 'row', gap: 8 },
  cal: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 12, gap: 8 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  month: { fontSize: 17, fontWeight: '800', color: C.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dow: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 13, fontWeight: '800', color: C.sub, paddingBottom: 6 },
  cell: { width: `${100 / 7}%`, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dotOn: { backgroundColor: C.main },
  num: { fontSize: 15, fontWeight: '700', color: C.text },
  hint: { textAlign: 'center', color: C.sub, fontSize: 14, marginTop: 4 },
  count: { fontSize: 15, fontWeight: '800', color: C.text },
});
