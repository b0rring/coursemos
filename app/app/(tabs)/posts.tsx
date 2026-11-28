import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import TabHeader from '../../components/TabHeader';
import PostCard, { tagsOf } from '../../components/PostCard';
import { useAuth } from '../../lib/auth';
import { go } from '../../lib/nav';
import { useOnline } from '../../lib/notify';
import { postScore } from '../../lib/hot';
import RequestCard from '../../components/RequestCard';
import { usePosts } from '../../lib/posts';
import { useRequests } from '../../lib/requests';
import type { Post, TravelRequest } from '../../lib/types';
import { refreshAll } from '../../lib/sync';
import { C, PAGE } from '../../lib/theme';

// 포스트 목록: 검색, 해시태그 필터, 글쓰기
export default function Posts() {
  const posts = usePosts();
  const router = useRouter();
  const { user } = useAuth();
  const online = useOnline();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('전체');
  const [hot, setHot] = useState(false); // 인기순: 공감과 댓글에 시간이 지날수록 줄어드는 가중
  const [view, setView] = useState<'posts' | 'requests'>('posts');
  const requests = useRequests();
  const reqList = requests
    .filter((r) => (r.title + r.body + r.region + r.owner).includes(q.trim()))
    .sort((a, b) => Number(a.closed) - Number(b.closed) || b.at - a.at); // 구하는 중인 글이 먼저
  const [refreshing, setRefreshing] = useState(false);

  const names = ['전체', ...[...new Set(posts.flatMap(tagsOf))].slice(0, 12)];
  const list = posts
    .filter((p) => (p.title + p.body + p.author + p.region).includes(q.trim()))
    .filter((p) => tag === '전체' || tagsOf(p).includes(tag))
    .sort((a, b) => (hot ? postScore(b) - postScore(a) : b.at - a.at));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TabHeader title="포스트">
        <Pressable style={s.write} onPress={() => go(router, user ? (view === 'posts' ? '/post/new' : '/request/new') : '/login')} accessibilityRole="button">
          <Ionicons name="create-outline" size={16} color="#fff" />
          <Text style={s.writeText}>{view === 'posts' ? '글쓰기' : '구인글'}</Text>
        </Pressable>
      </TabHeader>
      {!online && <Text style={s.offline}>서버에 연결하지 못했어요. 아래로 당겨서 다시 불러오세요</Text>}
      <FlatList
        refreshing={refreshing}
        onRefresh={async () => (setRefreshing(true), await refreshAll(), setRefreshing(false))}
        data={(view === 'posts' ? list : reqList) as (Post | TravelRequest)[]}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => ('ownerId' in item ? <RequestCard r={item} /> : <PostCard p={item} />)}
        ListHeaderComponent={
          <View>
            <View style={s.seg}>
              {([['posts', '포스트'], ['requests', '코스 구인']] as const).map(([k, n]) => (
                <Pressable key={k} style={[s.segBtn, view === k && s.segOn]} onPress={() => setView(k)} accessibilityRole="button" accessibilityState={{ selected: view === k }}>
                  <Text style={[s.segText, view === k && { color: C.text }]}>{n}</Text>
                </Pressable>
              ))}
            </View>
            <View style={{ paddingHorizontal: PAGE, paddingTop: 14 }}>
              <View style={s.search}>
                <Ionicons name="search" size={20} color={C.sub} />
                <TextInput style={s.input} placeholder="제목, 내용, 글쓴이, 지역 검색" placeholderTextColor={C.sub} value={q} onChangeText={setQ} returnKeyType="search" />
              </View>
            </View>
            {view === 'posts' && <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tags}>
              {names.map((n) => (
                <Pressable key={n} style={[s.chip, tag === n && s.chipOn]} onPress={() => setTag(n)} accessibilityRole="button" accessibilityState={{ selected: tag === n }}>
                  <Text style={[s.chipText, tag === n && { color: '#fff' }]}>{n === '전체' ? n : '#' + n}</Text>
                </Pressable>
              ))}
            </ScrollView>}
            <View style={s.countRow}>
              <Text style={s.countText}>{view === 'posts' ? `포스트 ${list.length}개` : `구인글 ${reqList.length}개`}</Text>
              {view === 'posts' && <Pressable onPress={() => setHot(!hot)} accessibilityRole="button" hitSlop={8}><Text style={s.sortText}>{hot ? '인기순' : '최신순'}</Text></Pressable>}
            </View>
          </View>
        }
        ListEmptyComponent={<Text style={s.empty}>{view === 'requests' ? '아직 구인글이 없어요. 가고 싶은 동네의 코스를 부탁해 보세요' : q || tag !== '전체' ? '찾는 포스트가 없어요' : '아직 포스트가 없어요. 글쓰기로 첫 포스트를 써 보세요'}</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  seg: { flexDirection: 'row', marginHorizontal: PAGE, marginTop: 4, padding: 3, borderRadius: 12, backgroundColor: C.soft2 },
  segBtn: { flex: 1, height: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  segOn: { backgroundColor: '#fff' },
  segText: { fontSize: 14, fontWeight: '800', color: C.sub },
  write: { height: 40, marginRight: 6, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.main, flexDirection: 'row', alignItems: 'center', gap: 4 },
  writeText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: C.field, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, fontSize: 15, color: C.text },
  tags: { gap: 6, paddingHorizontal: PAGE, paddingTop: 12 },
  chip: { height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontSize: 14, fontWeight: '800', color: C.body },
  countRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: PAGE, paddingTop: 16, paddingBottom: 8 },
  countText: { fontSize: 14, fontWeight: '700', color: C.sub },
  sortText: { fontSize: 14, fontWeight: '800', color: C.main },
  count: { fontSize: 14, fontWeight: '700', color: C.sub, paddingHorizontal: PAGE, paddingTop: 16, paddingBottom: 8 },
  offline: { marginHorizontal: PAGE, marginTop: 8, padding: 10, borderRadius: 10, backgroundColor: C.warnSoft, color: C.warn, fontSize: 13, fontWeight: '700' },
  empty: { textAlign: 'center', color: C.sub, fontSize: 15, marginTop: 30, paddingHorizontal: PAGE },
});
