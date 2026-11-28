import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { go } from '../lib/nav';
import { usePeople } from '../lib/people';
import { Post, toggleLike } from '../lib/posts';
import { C, PAGE } from '../lib/theme';
import CosmosBadge, { Cosmos } from './CosmosBadge';
import PhotoPager from './PhotoPager';

export const tagsOf = (p: Post) => (p.tags?.length ? p.tags : [p.kind]);

// 포스트 카드: 사진(옆으로 넘김)과 지역, 제목, 내용 미리보기, 해시태그, 글쓴이와 공감, 댓글 수
export default function PostCard({ p }: { p: Post }) {
  const router = useRouter();
  const { user } = useAuth();
  const author = usePeople().find((x) => x.key === p.authorId);
  const liked = !!user && p.likedBy.includes(user.id);
  const open = () => go(router, { pathname: '/post/[id]', params: { id: p.id } });

  return (
    <View style={s.card}>
      <View>
        <PhotoPager photos={p.photos} hue={p.hue} inset={PAGE * 2 + 2} height={160} />
        {!!p.region && (
          <View pointerEvents="none" style={s.region}>
            <Ionicons name="location-outline" size={13} color={C.main} />
            <Text style={s.regionText}>{p.region}</Text>
          </View>
        )}
      </View>
      <Pressable style={s.body} onPress={open} accessibilityRole="button">
        <Text style={s.title} numberOfLines={2}>{p.title}</Text>
        <Text style={s.text} numberOfLines={3}>{p.body}</Text>
        <View style={s.tags}>{tagsOf(p).map((t) => <Text key={t} style={s.tag}>#{t}</Text>)}</View>
      </Pressable>
      <View style={s.foot}>
        <Pressable style={s.author} onPress={() => go(router, { pathname: '/user/[key]', params: { key: p.authorId } })} accessibilityRole="button">
          <CosmosBadge popularity={author?.popularity ?? 0} size={16} />
          <Text style={s.authorName} numberOfLines={1}>{p.author}</Text>
        </Pressable>
        <View style={s.counts}>
          <Pressable style={s.count} onPress={() => (user ? toggleLike(p.id).catch(() => {}) : go(router, '/login'))} hitSlop={8} accessibilityRole="button" accessibilityLabel={liked ? '공감 취소' : '공감'}>
            <Cosmos petals={liked ? 8 : 0} color={C.main} size={18} center="#FFD166" />
            <Text style={s.countText}>{p.likedBy.length}</Text>
          </Pressable>
          <Pressable style={s.count} onPress={open} hitSlop={8} accessibilityRole="button" accessibilityLabel="댓글">
            <Ionicons name="chatbubble-outline" size={15} color={C.sub} />
            <Text style={s.countText}>{p.comments.length}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: 'hidden', marginHorizontal: PAGE, marginBottom: 12 },
  region: { position: 'absolute', right: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.94)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999 },
  regionText: { fontSize: 12, fontWeight: '800', color: C.text },
  body: { paddingHorizontal: 16, paddingTop: 14, gap: 7 },
  title: { fontSize: 17, fontWeight: '800', lineHeight: 23, color: C.text },
  text: { fontSize: 14, lineHeight: 22, color: C.body },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { fontSize: 12, fontWeight: '700', color: C.mainDeep, backgroundColor: C.mainSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: 'hidden' },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 10, paddingBottom: 14 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  authorName: { fontSize: 13, fontWeight: '700', color: C.text, flexShrink: 1 },
  counts: { flexDirection: 'row', gap: 12 },
  count: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  countText: { fontSize: 13, fontWeight: '700', color: C.sub },
});
