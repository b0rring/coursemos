import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { Post, ago, toggleLike } from '../lib/posts';
import { C } from '../lib/theme';
import { usePeople } from '../lib/people';
import Avatar from './Avatar';
import CosmosBadge from './CosmosBadge';
import PhotoPager from './PhotoPager';
import TranslateButton from './TranslateButton';
import { useTranslation } from '../lib/translate';

const LONG = 60; // 이보다 길거나 줄바꿈이 있으면 접어서 보여 주고 "더보기"를 단다

// 사진이 주인공인 포스트 카드. 사진은 옆으로 넘기고, 긴 글은 기본으로 접혀 있다.
export default function PostCard({ p }: { p: Post }) {
  const router = useRouter();
  const { user } = useAuth();
  const [more, setMore] = useState(false);
  const author = usePeople().find((x) => x.key === p.authorId);
  const pop = author?.popularity ?? 0;
  const tr = useTranslation([p.title, p.body]);
  const liked = !!user && p.likedBy.includes(user.id);
  const long = p.body.length > LONG || p.body.includes('\n');
  const open = () => router.push({ pathname: '/post/[id]', params: { id: p.id } });

  return (
    <View style={s.card}>
      <Pressable style={s.head} onPress={() => router.push({ pathname: '/user/[key]', params: { key: p.authorId } })} accessibilityRole="button">
        <Avatar uri={author?.avatar} size={34} />
        <View style={{ flex: 1 }}>
          <Text style={s.author}>{p.author}</Text>
          <Text style={s.meta}>{ago(p.at)}</Text>
        </View>
        <CosmosBadge popularity={pop} size={22} />
      </Pressable>
      <PhotoPager photos={p.photos} hue={p.hue} label={p.kind} />
      <View style={s.actions}>
        <Pressable onPress={() => (user ? toggleLike(p.id).catch(() => {}) : router.push('/login'))} hitSlop={8} accessibilityRole="button" accessibilityLabel={liked ? '공감 취소' : '공감'}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={28} color={liked ? '#E0314B' : C.text} />
        </Pressable>
        <Text style={s.count}>{p.likedBy.length}</Text>
        <Pressable onPress={open} hitSlop={8} accessibilityRole="button" accessibilityLabel="댓글">
          <Ionicons name="chatbubble-outline" size={26} color={C.text} />
        </Pressable>
        <Text style={s.count}>{p.comments.length}</Text>
      </View>
      <View style={s.text}>
        <Pressable onPress={open}><Text style={s.title} numberOfLines={2}>{tr.shown[0]}</Text></Pressable>
        <Text style={s.body} numberOfLines={more ? undefined : 2}>{tr.shown[1]}</Text>
        {long && (
          <Pressable onPress={() => setMore(!more)} hitSlop={8} accessibilityRole="button">
            <Text style={s.more}>{more ? '접기' : '더보기'}</Text>
          </Pressable>
        )}
        <TranslateButton lang={tr.lang} translated={tr.translated} busy={tr.busy} err={tr.err} onPress={tr.toggle} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, paddingBottom: 18, marginBottom: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 10 },
  author: { fontSize: 15, fontWeight: '800', color: C.text },
  meta: { fontSize: 13, color: C.sub },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingTop: 10 },
  count: { fontSize: 15, fontWeight: '700', color: C.text, marginRight: 10 },
  text: { paddingHorizontal: 14, paddingTop: 6, gap: 2 },
  title: { fontSize: 18, fontWeight: '800', color: C.text, lineHeight: 25 },
  body: { fontSize: 15, lineHeight: 22, color: C.sub },
  more: { fontSize: 14, fontWeight: '800', color: C.main, paddingVertical: 4 },
});
