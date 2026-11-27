import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import PhotoPager from '../../components/PhotoPager';
import TranslateButton from '../../components/TranslateButton';
import { useTranslation } from '../../lib/translate';
import { reportTarget } from '../../lib/report';
import { useAuth } from '../../lib/auth';
import { addComment, ago, toggleLike, usePosts } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

// 포스트 읽기 화면: 표지, 제목, 글쓴이, 본문, 공감, 댓글
export default function PostDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const p = usePosts().find((x) => x.id === id);
  const { user } = useAuth();
  const router = useRouter();
  const [text, setText] = useState('');
  const tr = useTranslation([p?.title ?? '', p?.body ?? '']);
  if (!p) return <Text style={{ padding: PAGE }}>글을 찾을 수 없어요</Text>;
  const liked = !!user && p.likedBy.includes(user.id);

  const like = () => (user ? toggleLike(p.id).catch(() => {}) : router.push('/login'));
  const send = () => {
    if (!user) return router.push('/login');
    if (text.trim()) (addComment(p.id, text.trim()).catch(() => {}), setText(''));
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '포스트', headerBackTitle: '뒤로', headerRight: () => (<Pressable onPress={() => reportTarget('post', p.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel="신고"><Ionicons name="flag-outline" size={22} color={C.sub} /></Pressable>) }} />
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.card }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 24 }}>
          <PhotoPager photos={p.photos} hue={p.hue} label={p.kind} />
          <View style={s.body}>
            <Text style={s.kind}>{p.kind}</Text>
            <Text style={s.title}>{tr.shown[0]}</Text>
            <View style={s.byline}>
              <Ionicons name="person-circle" size={32} color={C.sub} />
              <Text style={s.author}>{p.author}</Text>
              <Text style={s.meta}>{ago(p.at)}</Text>
            </View>
            <View style={s.rule} />
            <Text style={s.text}>{tr.shown[1]}</Text>
            <TranslateButton lang={tr.lang} translated={tr.translated} busy={tr.busy} err={tr.err} onPress={tr.toggle} />
            <Pressable style={[s.like, liked && s.likeOn]} onPress={like} accessibilityRole="button">
              <Ionicons name={liked ? 'heart' : 'heart-outline'} size={22} color={liked ? '#fff' : C.main} />
              <Text style={[s.likeText, liked && { color: '#fff' }]}>공감 {p.likedBy.length}</Text>
            </Pressable>
          </View>
          <View style={s.comments}>
            <Text style={s.h2}>댓글 {p.comments.length}</Text>
            {p.comments.map((c) => (
              <View key={c.id} style={s.comment}>
                <View style={s.byline}>
                  <Text style={s.cname}>{c.author}</Text>
                  <Text style={s.meta}>{ago(c.at)}</Text>
                </View>
                <Text style={s.ctext}>{c.text}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
        <View style={s.bar}>
          <TextInput style={s.input} placeholder="댓글을 남겨 보세요" value={text} onChangeText={setText} onSubmitEditing={send} />
          <Pressable style={s.send} onPress={send} accessibilityRole="button"><Text style={s.sendText}>등록</Text></Pressable>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const s = StyleSheet.create({
  body: { padding: PAGE, paddingTop: 24, gap: 10 },
  kind: { fontSize: 14, fontWeight: '800', color: C.main },
  title: { fontSize: 28, fontWeight: '900', color: C.text, lineHeight: 38 },
  byline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rule: { height: 1, backgroundColor: C.line, marginVertical: 6 },
  author: { fontSize: 15, fontWeight: '800', color: C.text },
  meta: { fontSize: 14, color: C.sub },
  text: { fontSize: 18, lineHeight: 32, color: C.text, marginTop: 6, marginBottom: 10 },
  like: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: C.main, paddingHorizontal: 18, marginTop: 12 },
  likeOn: { backgroundColor: C.main },
  likeText: { fontSize: 16, fontWeight: '800', color: C.main },
  comments: { padding: PAGE, gap: 10, backgroundColor: C.bg },
  h2: { fontSize: 17, fontWeight: '800', color: C.text },
  comment: { backgroundColor: C.card, borderRadius: 12, padding: 12, gap: 2 },
  cname: { fontSize: 15, fontWeight: '800', color: C.text },
  ctext: { fontSize: 15, lineHeight: 22, color: C.text },
  bar: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  input: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 14, fontSize: 16 },
  send: { minHeight: 48, borderRadius: 12, backgroundColor: C.main, paddingHorizontal: 18, justifyContent: 'center' },
  sendText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
