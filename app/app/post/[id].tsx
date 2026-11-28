import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import CosmosBadge, { Cosmos } from '../../components/CosmosBadge';
import Header, { HeaderIcon } from '../../components/Header';
import PhotoPager from '../../components/PhotoPager';
import { tagsOf } from '../../components/PostCard';
import { useAuth } from '../../lib/auth';
import { censor } from '../../lib/censor';
import { go } from '../../lib/nav';
import { usePeople } from '../../lib/people';
import { ask } from '../../lib/confirm';
import { addComment, ago, deletePost, toggleLike, usePosts } from '../../lib/posts';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

// 포스트 읽기 화면: 지역, 제목, 글쓴이, 사진, 본문, 해시태그, 공감, 댓글
export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePosts().find((x) => x.id === id);
  const author = usePeople().find((x) => x.key === p?.authorId);
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [cerr, setCerr] = useState('');
  if (!p) return <View style={{ flex: 1, backgroundColor: C.bg }}><Header title="포스트" /><Text style={{ padding: PAGE }}>글을 찾을 수 없어요</Text></View>;
  const liked = !!user && p.likedBy.includes(user.id);

  const like = () => (user ? toggleLike(p.id).catch(() => {}) : go(router, '/login'));
  const send = () => {
    if (!user) return go(router, '/login');
    const bad = censor(text);
    if (bad) return setCerr(bad);
    setCerr('');
    if (text.trim()) (addComment(p.id, text.trim()).catch((e) => setCerr(e instanceof Error ? e.message : '')), setText(''));
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="포스트" right={
        user?.id === p.authorId ? (
          <View style={{ flexDirection: 'row' }}>
            <HeaderIcon name="create-outline" label="수정" onPress={() => go(router, { pathname: '/post/new', params: { edit: p.id } })} />
            <HeaderIcon name="trash-outline" label="삭제" onPress={async () => { if (await ask('포스트를 지울까요?', '지운 포스트는 되돌릴 수 없어요')) { await deletePost(p.id).catch(() => {}); router.back(); } }} />
          </View>
        ) : (
          <HeaderIcon name="flag-outline" label="신고하기" onPress={() => reportTarget('post', p.id)} />
        )
      } />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
          <View style={s.article}>
            {!!p.region && (
              <View style={s.region}>
                <Ionicons name="location-outline" size={14} color={C.mainDeep} />
                <Text style={s.regionText}>{p.region}</Text>
              </View>
            )}
            <Text style={s.title}>{p.title}</Text>
            <Pressable style={s.by} onPress={() => go(router, { pathname: '/user/[key]', params: { key: p.authorId } })} accessibilityRole="button">
              <Avatar uri={author?.avatar} name={p.author} size={40} />
              <View>
                <View style={s.nameRow}>
                  <Text style={s.author}>{p.author}</Text>
                  <CosmosBadge popularity={author?.popularity ?? 0} size={18} />
                </View>
                <Text style={s.meta}>{ago(p.at)}</Text>
              </View>
            </Pressable>
            <View style={{ borderRadius: 18, overflow: 'hidden' }}>
              <PhotoPager photos={p.photos} hue={p.hue} inset={PAGE * 2} height={220} />
            </View>
            <Text style={s.text}>{p.body}</Text>
            <View style={s.tags}>{tagsOf(p).map((t) => <Text key={t} style={s.tag}>#{t}</Text>)}</View>
            <Pressable style={[s.like, liked && s.likeOn]} onPress={like} accessibilityRole="button" accessibilityState={{ selected: liked }}>
              <Cosmos petals={8} color={liked ? '#fff' : C.main} size={20} center="#FFD166" />
              <Text style={[s.likeText, liked && { color: '#fff' }]}>공감 {p.likedBy.length}</Text>
            </Pressable>
          </View>
          <View style={s.comments}>
            <Text style={s.h2}>댓글 {p.comments.length}개</Text>
            {p.comments.map((c) => (
              <View key={c.id} style={s.comment}>
                <Avatar name={c.author} size={34} />
                <View style={{ flex: 1 }}>
                  <View style={s.cTop}><Text style={s.cname}>{c.author}</Text><Text style={s.cago}>{ago(c.at)}</Text></View>
                  <Text style={s.ctext}>{c.text}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
        {!!cerr && <Text style={s.cerr}>{cerr}</Text>}
        <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
          <View style={s.field}>
            <TextInput style={s.input} placeholder="댓글을 남겨 보세요" placeholderTextColor={C.sub} value={text} onChangeText={setText} onSubmitEditing={send} />
          </View>
          <Pressable style={s.send} onPress={send} accessibilityRole="button"><Text style={s.sendText}>등록</Text></Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  article: { backgroundColor: C.card, padding: 20, gap: 14 },
  region: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.mainSoft, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  regionText: { fontSize: 13, fontWeight: '800', color: C.mainDeep },
  title: { fontSize: 26, lineHeight: 35, fontWeight: '900', letterSpacing: -0.5, color: C.text },
  by: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  author: { fontSize: 15, fontWeight: '800', color: C.text },
  meta: { fontSize: 12, color: C.sub },
  text: { fontSize: 16, lineHeight: 28, color: C.text },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { height: 32, lineHeight: 30, paddingHorizontal: 10, borderRadius: 999, backgroundColor: C.bg, borderWidth: 1, borderColor: C.line, color: C.mainDeep, fontSize: 13, fontWeight: '700', overflow: 'hidden' },
  like: { alignSelf: 'flex-start', height: 44, paddingHorizontal: 16, borderRadius: 999, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#fff', borderWidth: 1, borderColor: C.field },
  likeOn: { backgroundColor: C.main, borderColor: C.main },
  likeText: { fontSize: 14, fontWeight: '800', color: C.body },
  comments: { backgroundColor: C.card, marginTop: 10, paddingHorizontal: 20, paddingTop: 18, paddingBottom: 20 },
  h2: { fontSize: 17, fontWeight: '900', color: C.text, marginBottom: 6 },
  comment: { flexDirection: 'row', gap: 10, paddingVertical: 12, borderTopWidth: 1, borderTopColor: C.rule },
  cTop: { flexDirection: 'row', justifyContent: 'space-between' },
  cname: { fontSize: 14, fontWeight: '800', color: C.text },
  cago: { fontSize: 12, color: C.sub },
  ctext: { fontSize: 14, lineHeight: 21, color: C.body, marginTop: 2 },
  cerr: { color: C.warn, fontSize: 13, fontWeight: '700', paddingHorizontal: 16, paddingVertical: 6, backgroundColor: C.card },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  field: { flex: 1, height: 46, borderRadius: 23, backgroundColor: C.soft2, paddingHorizontal: 16, justifyContent: 'center' },
  input: { fontSize: 15, color: C.text },
  send: { height: 46, paddingHorizontal: 16, borderRadius: 23, backgroundColor: C.main, justifyContent: 'center' },
  sendText: { color: '#fff', fontSize: 15, fontWeight: '800' },
});
