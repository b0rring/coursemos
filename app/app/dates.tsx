import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Header from '../components/Header';
import TourCard from '../components/TourCard';
import { useTours } from '../lib/data';
import { Tour } from '../lib/types';
import { C, PAGE } from '../lib/theme';

const DAYS = ['일', '월', '화', '수', '목', '금', '토'];

// 그 달의 날짜 칸. 앞쪽은 1일의 요일만큼 비운다.
export function monthCells(year: number, month: number): (number | null)[] {
  const first = new Date(year, month, 1).getDay();
  const last = new Date(year, month + 1, 0).getDate();
  return [...Array(first).fill(null), ...Array.from({ length: last }, (_, i) => i + 1)];
}

const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
// 그날 진행되는 투어: 날짜가 있는 투어는 그 날짜만, 날짜가 없는 예전 투어는 요일로 맞춘다
const onDay = (t: Tour, y: number, m: number, d: number) => (t.date ? t.date === iso(y, m, d) : t.weekdays.includes(new Date(y, m, d).getDay()));

// 날짜로 찾기: 달력에서 날짜를 고르면 그날 진행되는 투어만 보여 준다. 투어가 있는 날에는 점이 찍힌다.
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
  const isWeekendDay = (t: Tour) => (t.date ? [0, 6].includes(new Date(t.date + 'T00:00:00').getDay()) : t.weekdays.includes(0) || t.weekdays.includes(6));
  const result = weekend
    ? tours.filter((t) => isWeekendDay(t) && (!t.date || t.date.startsWith(iso(ym.y, ym.m, 1).slice(0, 7))))
    : sel
      ? tours.filter((t) => onDay(t, sel.getFullYear(), sel.getMonth(), sel.getDate()))
      : [];
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const heading = weekend ? `${ym.m + 1}월 주말에 진행되는 투어` : sel ? `${sel.getMonth() + 1}월 ${sel.getDate()}일 ${DAYS[sel.getDay()]}요일` : '';

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="날짜로 찾기" />
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
        <View style={{ paddingHorizontal: PAGE, paddingTop: 20 }}>
          <Text style={s.title}>언제 떠나시나요?</Text>
          <Text style={s.sub}>날짜를 고르면 그날 진행되는 투어만 모아서 보여드려요</Text>
        </View>
        <View style={s.cal}>
          <View style={s.nav}>
            <Pressable style={s.navBtn} onPress={() => shift(-1)} accessibilityRole="button" accessibilityLabel="이전 달"><Ionicons name="chevron-back" size={22} color={C.text} /></Pressable>
            <Text style={s.month}>{ym.y}년 {ym.m + 1}월</Text>
            <Pressable style={s.navBtn} onPress={() => shift(1)} accessibilityRole="button" accessibilityLabel="다음 달"><Ionicons name="chevron-forward" size={22} color={C.text} /></Pressable>
          </View>
          <View style={s.grid}>
            {DAYS.map((d, i) => <Text key={d} style={[s.dow, i === 0 && { color: C.warn }, i === 6 && { color: '#2563C9' }]}>{d}</Text>)}
            {monthCells(ym.y, ym.m).map((d, i) => {
              if (d === null) return <View key={'e' + i} style={s.cell} />;
              const date = new Date(ym.y, ym.m, d);
              const dow = date.getDay();
              const past = date < today;
              const on = !weekend && !!sel && sel.getTime() === date.getTime();
              const inWeekend = weekend && (dow === 0 || dow === 6);
              const has = tours.some((t) => onDay(t, ym.y, ym.m, d));
              return (
                <Pressable key={d} style={[s.cell, on && s.cellOn, inWeekend && { backgroundColor: C.mainSoft }]} disabled={past} onPress={() => (setSel(date), setWeekend(false))} accessibilityRole="button" accessibilityLabel={`${ym.m + 1}월 ${d}일${has ? ', 투어 있음' : ''}`}>
                  <Text style={[s.num, dow === 0 && { color: C.warn }, dow === 6 && { color: '#2563C9' }, past && { opacity: 0.3 }, on && { color: '#fff' }]}>{d}</Text>
                  <View style={[s.dot, has && { backgroundColor: on ? '#fff' : C.main }]} />
                </Pressable>
              );
            })}
          </View>
          <View style={s.row}>
            <Pressable style={[s.pill, weekend && s.pillOn]} onPress={() => (setWeekend(!weekend), setSel(null))} accessibilityRole="button"><Text style={[s.pillText, weekend && { color: '#fff' }]}>주말</Text></Pressable>
            <Pressable style={s.pill} onPress={() => (setWeekend(false), setSel(null))} accessibilityRole="button"><Text style={s.pillText}>초기화</Text></Pressable>
          </View>
        </View>
        {(sel || weekend) && (
          <View style={s.resHead}>
            <Text style={s.h2}>{heading}</Text>
            <Text style={s.count}>투어 {result.length}개</Text>
          </View>
        )}
        <View style={{ paddingHorizontal: PAGE, gap: 10 }}>
          {result.map((t) => <TourCard key={t.id} t={t} thumb={64} />)}
          {(sel || weekend) && !result.length && <Text style={s.empty}>이 날에 진행되는 투어가 없어요</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 24, fontWeight: '900', letterSpacing: -0.4, color: C.text },
  sub: { fontSize: 14, color: C.sub, marginTop: 6 },
  cal: { marginHorizontal: PAGE, marginTop: 18, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 12, paddingBottom: 16 },
  nav: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  navBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  month: { fontSize: 17, fontWeight: '900', color: C.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 4 },
  dow: { width: `${100 / 7}%`, textAlign: 'center', fontSize: 12, fontWeight: '800', color: C.sub, paddingVertical: 6 },
  cell: { width: `${100 / 7}%`, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 2 },
  cellOn: { backgroundColor: C.main },
  num: { fontSize: 15, fontWeight: '800', color: C.text },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: 'transparent' },
  row: { flexDirection: 'row', gap: 6, marginTop: 12, paddingHorizontal: 4 },
  pill: { height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  pillOn: { backgroundColor: C.main, borderColor: C.main },
  pillText: { fontSize: 14, fontWeight: '800', color: C.body },
  resHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: PAGE, paddingTop: 22, paddingBottom: 10 },
  h2: { fontSize: 18, fontWeight: '900', color: C.text },
  count: { fontSize: 14, fontWeight: '700', color: C.sub },
  empty: { textAlign: 'center', color: C.sub, fontSize: 15, marginTop: 10 },
});
