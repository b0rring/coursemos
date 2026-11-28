import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import TabHeader from '../../components/TabHeader';
import PostCard, { tagsOf } from '../../components/PostCard';
import { useAuth } from '../../lib/auth';
import { go } from '../../lib/nav';
import { useOnline } from '../../lib/notify';
import { usePosts } from '../../lib/posts';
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
  const [refreshing, setRefreshing] = useState(false);

  const names = ['전체', ...[...new Set(posts.flatMap(tagsOf))].slice(0, 12)];
  const list = posts
    .filter((p) => (p.title + p.body + p.author + p.region).includes(q.trim()))
    .filter((p) => tag === '전체' || tagsOf(p).includes(tag))
    .sort((a, b) => b.at - a.at);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TabHeader title="포스트">
        <Pressable style={s.write} onPress={() => go(router, user ? '/post/new' : '/login')} accessibilityRole="button">
          <Ionicons name="create-outline" size={16} color="#fff" />
          <Text style={s.writeText}>글쓰기</Text>
        </Pressable>
      </TabHeader>
      {!online && <Text style={s.offline}>서버에 연결하지 못했어요. 아래로 당겨서 다시 불러오세요</Text>}
      <FlatList
        refreshing={refreshing}
        onRefresh={async () => (setRefreshing(true), await refreshAll(), setRefreshing(false))}
        data={list}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => <PostCard p={item} />}
        ListHeaderComponent={
          <View>
            <View style={{ paddingHorizontal: PAGE, paddingTop: 14 }}>
              <View style={s.search}>
                <Ionicons name="search" size={20} color={C.sub} />
                <TextInput style={s.input} placeholder="제목, 내용, 글쓴이, 지역 검색" placeholderTextColor={C.sub} value={q} onChangeText={setQ} returnKeyType="search" />
              </View>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.tags}>
              {names.map((n) => (
                <Pressable key={n} style={[s.chip, tag === n && s.chipOn]} onPress={() => setTag(n)} accessibilityRole="button" accessibilityState={{ selected: tag === n }}>
                  <Text style={[s.chipText, tag === n && { color: '#fff' }]}>{n === '전체' ? n : '#' + n}</Text>
                </Pressable>
              ))}
            </ScrollView>
            <Text style={s.count}>포스트 {list.length}개</Text>
          </View>
        }
        ListEmptyComponent={<Text style={s.empty}>{q || tag !== '전체' ? '찾는 포스트가 없어요' : '아직 포스트가 없어요. 글쓰기로 첫 포스트를 써 보세요'}</Text>}
      />
    </View>
  );
}

const s = StyleSheet.create({
  write: { height: 40, marginRight: 6, paddingHorizontal: 14, borderRadius: 12, backgroundColor: C.main, flexDirection: 'row', alignItems: 'center', gap: 4 },
  writeText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  search: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: C.field, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, fontSize: 15, color: C.text },
  tags: { gap: 6, paddingHorizontal: PAGE, paddingTop: 12 },
  chip: { height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontSize: 14, fontWeight: '800', color: C.body },
  count: { fontSize: 14, fontWeight: '700', color: C.sub, paddingHorizontal: PAGE, paddingTop: 16, paddingBottom: 8 },
  offline: { marginHorizontal: PAGE, marginTop: 8, padding: 10, borderRadius: 10, backgroundColor: C.warnSoft, color: C.warn, fontSize: 13, fontWeight: '700' },
  empty: { textAlign: 'center', color: C.sub, fontSize: 15, marginTop: 30, paddingHorizontal: PAGE },
});
