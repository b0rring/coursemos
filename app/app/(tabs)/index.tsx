import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { refreshAll } from '../../lib/sync';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CosmosBadge from '../../components/CosmosBadge';
import PostCard from '../../components/PostCard';
import SearchBar from '../../components/SearchBar';
import { useNotes, useOnline } from '../../lib/notify';
import { usePeople } from '../../lib/people';
import { usePosts } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

// 홈: 위에는 이름과 검색과 알림, 이번 달 랭킹 세 명, 그 아래로 포스트 목록. 투어를 찾는 도구는 투어 탭에 모았다.
export default function Home() {
  const top = useSafeAreaInsets().top;
  const posts = usePosts();
  const router = useRouter();
  const unread = useNotes().filter((n) => !n.read).length;
  const online = useOnline();
  const top3 = usePeople().filter((p) => p.tours.length > 0).slice(0, 3);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const toggle = () => (setOpen(!open), open && setQ('')); // 닫으면 검색어도 지운다

  const list = posts.filter((p) => (p.title + p.body + p.author).includes(q.trim())).sort((a, b) => b.at - a.at);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: top + 8 }}>
      <View style={s.head}>
        <Text style={s.h1}>코스모스</Text>
        <View style={s.icons}>
          <Pressable style={s.icon} onPress={toggle} accessibilityRole="button" accessibilityLabel={open ? '검색 닫기' : '검색'}>
            <Ionicons name={open ? 'close' : 'search'} size={26} color={C.text} />
          </Pressable>
          <Pressable style={s.icon} onPress={() => router.push('/notifications')} accessibilityRole="button" accessibilityLabel="알림">
            <Ionicons name="notifications-outline" size={26} color={C.text} />
            {unread > 0 && <View style={s.dot}><Text style={s.dotText}>{unread > 9 ? '9+' : unread}</Text></View>}
          </Pressable>
        </View>
      </View>
      {open && <SearchBar style={{ marginHorizontal: PAGE, marginBottom: 8 }} value={q} onChange={setQ} placeholder="제목, 내용, 글쓴이 검색" autoFocus />}
      {!online && <Text style={s.offline}>서버에 연결하지 못했어요. 아래로 당겨서 다시 불러오세요</Text>}
      <FlatList
        ListHeaderComponent={
          top3.length > 0 ? (
            <View style={s.rankBox}>
              <View style={s.rankHead}>
                <Text style={s.rankTitle}>이번 달 랭킹</Text>
                <Pressable onPress={() => router.push('/ranking')} hitSlop={8} accessibilityRole="button"><Text style={s.rankMore}>전체 보기</Text></Pressable>
              </View>
              {top3.map((p, i) => (
                <Pressable key={p.key} style={s.rankRow} onPress={() => router.push({ pathname: '/user/[key]', params: { key: p.key } })} accessibilityRole="button">
                  <Text style={s.rankNo}>{i + 1}</Text>
                  <Text style={s.rankName}>{p.name}</Text>
                  <CosmosBadge popularity={p.popularity} size={22} />
                </Pressable>
              ))}
            </View>
          ) : undefined
        }
        refreshing={refreshing}
        onRefresh={async () => (setRefreshing(true), await refreshAll(), setRefreshing(false))}
        data={list}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PostCard p={item} />}
        ListEmptyComponent={<Text style={s.empty}>{q ? '찾는 포스트가 없어요' : '아직 포스트가 없어요. 가운데 + 버튼으로 첫 포스트를 써 보세요'}</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAGE, marginBottom: 8 },
  h1: { fontSize: 28, fontWeight: '900', color: C.text },
  icons: { flexDirection: 'row', marginRight: -10 },
  icon: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 6, right: 4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#E0314B', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotText: { color: '#fff', fontSize: 11, fontWeight: '900' },
  offline: { marginHorizontal: PAGE, marginBottom: 8, padding: 10, borderRadius: 10, backgroundColor: '#FFF1E8', color: C.warn, fontSize: 13, fontWeight: '700' },
  rankBox: { marginHorizontal: PAGE, marginBottom: 12, backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 14, gap: 8 },
  rankHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rankTitle: { fontSize: 16, fontWeight: '800', color: C.text },
  rankMore: { fontSize: 13, fontWeight: '700', color: C.main },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 34 },
  rankNo: { width: 20, fontSize: 16, fontWeight: '900', color: C.main },
  rankName: { flex: 1, fontSize: 15, fontWeight: '800', color: C.text },
  empty: { textAlign: 'center', color: C.sub, fontSize: 16, marginTop: 40, paddingHorizontal: PAGE },
});
