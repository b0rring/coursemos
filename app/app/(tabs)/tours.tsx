import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Chip from '../../components/Chip';
import TabHeader from '../../components/TabHeader';
import TourCard from '../../components/TourCard';
import { useReviews, useTours } from '../../lib/data';
import { tourScore } from '../../lib/hot';
import { Pos, km, kmText, myPos } from '../../lib/location';
import { go } from '../../lib/nav';
import { C, PAGE } from '../../lib/theme';

const PRICES = [30000, 50000, 100000];
const SORTS = ['인기순', '최신순', '낮은 가격순', '가까운 순'] as const;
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
  const reviews = useReviews();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const params = useLocalSearchParams<{ region?: string; q?: string }>();
  useEffect(() => {
    if (params.q !== undefined) setQ(params.q);
  }, [params.q]);
  const [region, setRegion] = useState('');
  useEffect(() => {
    if (params.region) (setRegion(params.region), setOpen(true));
  }, [params.region]);
  const [stay, setStay] = useState<'' | 'day' | 'night'>('');
  const [maxPrice, setMaxPrice] = useState(0);
  const [bizOnly, setBizOnly] = useState(false);
  const [sort, setSort] = useState<Sort>('인기순');
  const [pos, setPos] = useState<Pos | null>(null);
  const [locErr, setLocErr] = useState('');
  const pickSort = async (o: Sort) => {
    setSort(o);
    setLocErr('');
    if (o === '가까운 순' && !pos) {
      try {
        setPos(await myPos());
      } catch (e) {
        setLocErr(e instanceof Error ? e.message : '내 위치를 찾지 못했어요');
        setSort('인기순');
      }
    }
  };
  // 투어에서 내게 가장 가까운 코스 장소까지의 거리 (코스 지도를 안 만든 투어는 없다)
  const far = (t: (typeof tours)[number]) => (pos && t.stops.length ? Math.min(...t.stops.map((p) => km(pos, { lat: p.lat, lng: p.lng }))) : Infinity);

  const regions = [...new Set(tours.map((t) => t.region))];
  const count = [region, stay, maxPrice, bizOnly, sort !== '인기순'].filter(Boolean).length;
  const reset = () => (setRegion(''), setStay(''), setMaxPrice(0), setBizOnly(false), setSort('인기순'));

  const list = tours
    .filter((t) => (t.title + t.region + t.host).includes(q.trim()))
    .filter((t) => (!region || t.region === region) && (!maxPrice || t.price <= maxPrice) && (!bizOnly || t.business))
    .filter((t) => !stay || (stay === 'day') === (t.days === '당일'))
    .sort((a, b) => (sort === '낮은 가격순' ? a.price - b.price : sort === '가까운 순' ? far(a) - far(b) : sort === '최신순' ? Number(b.id) - Number(a.id) : tourScore(b, reviews) - tourScore(a, reviews)));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TabHeader title="투어" />
      <FlatList
        data={list}
        keyExtractor={(t) => t.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 100, gap: 10 }}
        ItemSeparatorComponent={undefined}
        renderItem={({ item }) => <View style={{ paddingHorizontal: PAGE, gap: 4 }}>
            {sort === '가까운 순' && far(item) !== Infinity && <Text style={s.dist}>내 위치에서 {kmText(far(item))}</Text>}
            <TourCard t={item} />
          </View>}
        ListHeaderComponent={
          <View style={{ gap: 12, marginBottom: 6 }}>
            <View style={s.head}>
              <View style={s.search}>
                <Ionicons name="search" size={20} color={C.sub} />
                <TextInput style={s.input} placeholder="지역이나 투어 이름" placeholderTextColor={C.sub} value={q} onChangeText={setQ} returnKeyType="search" />
              </View>
              <Pressable style={s.filter} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityLabel={`필터 ${count}개 적용됨`}>
                <Ionicons name="options-outline" size={20} color="#fff" />
                <Text style={s.filterText}>{count}</Text>
              </Pressable>
            </View>
            <View style={s.head}>
              <Pressable style={[s.quick, { backgroundColor: C.mainSoft }]} onPress={() => go(router, '/match')} accessibilityRole="button">
                <Ionicons name="sparkles-outline" size={18} color={C.mainDeep} />
                <Text style={[s.quickText, { color: C.mainDeep }]}>AI 투어 추천</Text>
              </Pressable>
              <Pressable style={[s.quick, { backgroundColor: '#fff', borderWidth: 1, borderColor: C.field }]} onPress={() => go(router, '/dates')} accessibilityRole="button">
                <Ionicons name="calendar-outline" size={18} color={C.main} />
                <Text style={s.quickText}>날짜로 찾기</Text>
              </Pressable>
            </View>
            {open && (
              <View style={s.panel}>
                <Group title="지역">
                  {regions.map((r) => <Chip key={r} label={r} on={region === r} onPress={() => setRegion(region === r ? '' : r)} />)}
                </Group>
                <Group title="기간">
                  <Chip label="당일" on={stay === 'day'} onPress={() => setStay(stay === 'day' ? '' : 'day')} />
                  <Chip label="숙박" on={stay === 'night'} onPress={() => setStay(stay === 'night' ? '' : 'night')} />
                </Group>
                <Group title="투어 1회 금액">
                  {PRICES.map((p) => <Chip key={p} label={`${p / 10000}만원 이하`} on={maxPrice === p} onPress={() => setMaxPrice(maxPrice === p ? 0 : p)} />)}
                </Group>
                <Group title="진행자">
                  <Chip label="사업자만" on={bizOnly} onPress={() => setBizOnly(!bizOnly)} />
                </Group>
                <Group title="정렬">
                  {SORTS.map((o) => <Chip key={o} label={o} on={sort === o} onPress={() => pickSort(o)} />)}
                </Group>
                <Pressable onPress={reset} style={s.reset} accessibilityRole="button"><Text style={s.resetText}>필터 모두 지우기</Text></Pressable>
              </View>
            )}
            <View style={s.countRow}>
              <Text style={s.count}>투어 {list.length}개</Text>
              <Text style={s.count}>{sort}</Text>
              {!!locErr && <Text style={[s.count, { color: C.warn }]}>{locErr}</Text>}
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={s.empty}>찾는 투어가 없어요</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: PAGE },
  search: { flex: 1, height: 50, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: C.field, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, fontSize: 15, color: C.text },
  filter: { width: 58, height: 50, borderRadius: 14, backgroundColor: C.main, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  filterText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  quick: { flex: 1, height: 46, borderRadius: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  quickText: { fontSize: 15, fontWeight: '800', color: C.text },
  panel: { marginHorizontal: PAGE, padding: 16, gap: 14, backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: C.line },
  gtitle: { fontSize: 13, fontWeight: '800', color: C.sub },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reset: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  resetText: { fontSize: 14, fontWeight: '800', color: C.warn },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PAGE, marginTop: 6 },
  dist: { fontSize: 13, fontWeight: '800', color: C.main },
  count: { fontSize: 14, fontWeight: '700', color: C.sub },
  empty: { textAlign: 'center', color: C.sub, fontSize: 16, marginTop: 40 },
});
