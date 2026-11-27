import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PostCard from '../../components/PostCard';
import SearchBar from '../../components/SearchBar';
import { usePosts } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

export default function Home() {
  const top = useSafeAreaInsets().top;
  const posts = usePosts();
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
  empty: { textAlign: 'center', color: C.sub, fontSize: 16, marginTop: 40 },
});
