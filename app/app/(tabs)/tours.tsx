import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Chip from '../../components/Chip';
import SearchBar from '../../components/SearchBar';
import TourCard from '../../components/TourCard';
import { useTours } from '../../lib/data';
import { C, PAGE } from '../../lib/theme';

const PRICES = [30000, 50000, 100000];
const SORTS = ['인기순', '낮은 가격순', '최신순'] as const;
type Sort = (typeof SORTS)[number];

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.gtitle}>{title}</Text>
      <View style={s.row}>{children}</View>
    </View>
  );
}

export default function Tours() {
  const tours = useTours();
  const top = useSafeAreaInsets().top;
  const router = useRouter();
  const [kind, setKind] = useState<'' | 'tour' | 'consult'>('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const params = useLocalSearchParams<{ region?: string }>();
  const [region, setRegion] = useState('');
  useEffect(() => {
    if (params.region) (setRegion(params.region), setOpen(true));
  }, [params.region]);
  const [stay, setStay] = useState<'' | 'day' | 'night'>('');
  const [maxPrice, setMaxPrice] = useState(0);
  const [bizOnly, setBizOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('인기순');

  const regions = [...new Set(tours.map((t) => t.region))];
  const count = [kind, region, stay, maxPrice, bizOnly, sort !== '인기순'].filter(Boolean).length;
  const reset = () => (setKind(''), setRegion(''), setStay(''), setMaxPrice(0), setBizOnly(false), setSort('인기순'));

  const list = tours
    .filter((t) => (t.title + t.region + t.host).includes(q.trim()))
    .filter((t) => (!region || t.region === region) && (!maxPrice || t.price <= maxPrice) && (!bizOnly || t.business))
    .filter((t) => !kind || t.type === kind)
    .filter((t) => !stay || (stay === 'day') === (t.days === '당일'))
    .sort((a, b) => (sort === '인기순' ? b.popularity - a.popularity : sort === '낮은 가격순' ? a.price - b.price : Number(b.id.slice(1)) - Number(a.id.slice(1))));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: top + 8 }}>
      <View style={s.head}>
        <SearchBar style={{ flex: 1 }} value={q} onChange={setQ} placeholder="지역이나 투어 이름" />
        <Pressable style={[s.filter, count > 0 && s.filterOn]} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel="필터">
          <Ionicons name="options-outline" size={22} color={count > 0 ? '#fff' : C.main} />
          {count > 0 && <Text style={s.filterText}>{count}</Text>}
        </Pressable>
      </View>
      {open && (
        <View style={s.panel}>
          <Group title="유형">
            <Chip label="투어" on={kind === 'tour'} onPress={() => setKind(kind === 'tour' ? '' : 'tour')} />
            <Chip label="여행 계획 컨설팅" on={kind === 'consult'} onPress={() => setKind(kind === 'consult' ? '' : 'consult')} />
          </Group>
          <Group title="지역">
            {regions.map((r) => <Chip key={r} label={r} on={region === r} onPress={() => setRegion(region === r ? '' : r)} />)}
          </Group>
          <Group title="기간">
            <Chip label="당일" on={stay === 'day'} onPress={() => setStay(stay === 'day' ? '' : 'day')} />
            <Chip label="숙박" on={stay === 'night'} onPress={() => setStay(stay === 'night' ? '' : 'night')} />
          </Group>
          <Group title="1인 금액">
            {PRICES.map((p) => <Chip key={p} label={`${p / 10000}만원 이하`} on={maxPrice === p} onPress={() => setMaxPrice(maxPrice === p ? 0 : p)} />)}
          </Group>
          <Group title="진행자">
            <Chip label="사업자만" on={bizOnly} onPress={() => setBizOnly(!bizOnly)} />
          </Group>
          <Group title="정렬">
            {SORTS.map((o) => <Chip key={o} label={o} on={sort === o} onPress={() => setSort(o)} />)}
          </Group>
          {count > 0 && <Pressable onPress={reset} style={s.reset} accessibilityRole="button"><Text style={s.resetText}>필터 모두 지우기</Text></Pressable>}
        </View>
      )}
      <View style={s.quick}>
        <Pressable style={s.qbtn} onPress={() => router.push('/match')} accessibilityRole="button"><Ionicons name="sparkles" size={18} color="#5B3FD0" /><Text style={[s.qtext, { color: '#5B3FD0' }]}>AI 투어 추천</Text></Pressable>
        <Pressable style={s.qbtn} onPress={() => router.push('/ranking')} accessibilityRole="button"><Ionicons name="trophy" size={18} color="#F5A524" /><Text style={s.qtext}>랭킹</Text></Pressable>
        <Pressable style={s.qbtn} onPress={() => router.push('/dates')} accessibilityRole="button"><Ionicons name="calendar" size={18} color={C.main} /><Text style={s.qtext}>날짜로 찾기</Text></Pressable>
        <Pressable style={s.qbtn} onPress={() => router.push('/consulting')} accessibilityRole="button"><Ionicons name="chatbubbles" size={18} color="#5B3FD0" /><Text style={s.qtext}>컨설팅</Text></Pressable>
      </View>
      <FlatList
        data={list}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: PAGE, gap: 14 }}
        renderItem={({ item }) => <TourCard t={item} />}
        ListHeaderComponent={<Text style={s.count}>투어 {list.length}개</Text>}
        ListEmptyComponent={<Text style={s.empty}>찾는 투어가 없어요</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', gap: 8, paddingHorizontal: PAGE },
  filter: { minHeight: 48, minWidth: 48, flexDirection: 'row', gap: 4, borderRadius: 12, borderWidth: 1, borderColor: C.main, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center' },
  filterOn: { backgroundColor: C.main },
  filterText: { fontSize: 16, fontWeight: '800', color: '#fff' },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: PAGE, paddingTop: 12 },
  qbtn: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 40, borderRadius: 20, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14 },
  qtext: { fontSize: 14, fontWeight: '800', color: C.text },
  panel: { margin: PAGE, marginBottom: 0, padding: 14, gap: 14, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line },
  gtitle: { fontSize: 14, fontWeight: '800', color: C.sub },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reset: { alignSelf: 'flex-end', minHeight: 40, justifyContent: 'center' },
  resetText: { fontSize: 15, fontWeight: '800', color: C.warn },
  count: { fontSize: 14, color: C.sub, marginBottom: 2 },
  empty: { textAlign: 'center', color: C.sub, fontSize: 16, marginTop: 40 },
});
