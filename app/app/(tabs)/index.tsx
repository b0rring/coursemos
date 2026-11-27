import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PostCard from '../../components/PostCard';
import SearchBar from '../../components/SearchBar';
import { levelOf } from '../../lib/badge';
import { usePeople } from '../../lib/people';
import { usePosts } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

type Icon = keyof typeof Ionicons.glyphMap;
const SHORTS: { label: string; icon: Icon; to: string }[] = [
  { label: '투어 찾기', icon: 'map-outline', to: '/tours' },
  { label: 'AI 도우미', icon: 'sparkles-outline', to: '/ai' },
  { label: '지역 지도', icon: 'location-outline', to: '/regions' },
  { label: '날짜로 찾기', icon: 'calendar-outline', to: '/dates' },
  { label: '컨설팅', icon: 'chatbubbles-outline', to: '/consulting' },
  { label: '랭킹', icon: 'trophy-outline', to: '/ranking' },
];

export default function Home() {
  const top = useSafeAreaInsets().top;
  const posts = usePosts();
  const router = useRouter();
  const top3 = usePeople().filter((p) => p.tours.length > 0).slice(0, 3);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const toggle = () => (setOpen(!open), open && setQ('')); // 닫으면 검색어도 지운다

  const list = posts.filter((p) => (p.title + p.body + p.author).includes(q.trim())).sort((a, b) => b.at - a.at);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: top + 8 }}>
      <View style={s.head}>
        <Text style={s.h1}>코스모스</Text>
        <Pressable style={s.icon} onPress={toggle} accessibilityRole="button" accessibilityLabel={open ? '검색 닫기' : '검색'}>
          <Ionicons name={open ? 'close' : 'search'} size={26} color={C.text} />
        </Pressable>
      </View>
      {open && <SearchBar style={{ marginHorizontal: PAGE, marginBottom: 8 }} value={q} onChange={setQ} placeholder="제목, 내용, 글쓴이 검색" autoFocus />}
      <FlatList
        ListHeaderComponent={
          <View style={s.dash}>
            <View style={s.shorts}>
              {SHORTS.map((x) => (
                <Pressable key={x.label} style={s.short} onPress={() => router.push(x.to as never)} accessibilityRole="button">
                  <View style={s.shortIc}><Ionicons name={x.icon} size={24} color={C.main} /></View>
                  <Text style={s.shortText}>{x.label}</Text>
                </Pressable>
              ))}
            </View>
            <View style={s.rankBox}>
              <View style={s.rankHead}>
                <Text style={s.rankTitle}>이번 달 랭킹</Text>
                <Pressable onPress={() => router.push('/ranking')} hitSlop={8} accessibilityRole="button"><Text style={s.rankMore}>전체 보기</Text></Pressable>
              </View>
              {top3.map((p, i) => (
                <Pressable key={p.key} style={s.rankRow} onPress={() => router.push({ pathname: '/user/[key]', params: { key: p.key } })} accessibilityRole="button">
                  <Text style={s.rankNo}>{i + 1}</Text>
                  <Text style={s.rankName}>{p.name}</Text>
                  <Text style={s.rankLv}>{levelOf(p.popularity).name}</Text>
                  <Text style={s.rankPop}>{p.popularity}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        data={list}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard p={item} />}
        ListEmptyComponent={<Text style={s.empty}>찾는 포스트가 없어요</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAGE, marginBottom: 8 },
  h1: { fontSize: 28, fontWeight: '900', color: C.text },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', marginRight: -10 },
  dash: { gap: 12, paddingHorizontal: PAGE, paddingBottom: 12 },
  shorts: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  short: { width: '33.33%', alignItems: 'center', gap: 6 },
  shortIc: { width: 52, height: 52, borderRadius: 16, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' },
  shortText: { fontSize: 13, fontWeight: '700', color: C.text },
  rankBox: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14, gap: 8 },
  rankHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rankTitle: { fontSize: 16, fontWeight: '800', color: C.text },
  rankMore: { fontSize: 13, fontWeight: '700', color: C.main },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 32 },
  rankNo: { width: 20, fontSize: 16, fontWeight: '900', color: C.main },
  rankName: { flex: 1, fontSize: 15, fontWeight: '800', color: C.text },
  rankLv: { fontSize: 13, color: C.sub },
  rankPop: { fontSize: 15, fontWeight: '800', color: C.text, minWidth: 40, textAlign: 'right' },
  empty: { textAlign: 'center', color: C.sub, fontSize: 16, marginTop: 40 },
});
