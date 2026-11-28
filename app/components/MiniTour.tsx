import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tour } from '../lib/types';
import { go } from '../lib/nav';
import { photoUrl } from '../lib/net';
import { C } from '../lib/theme';

// 작은 투어 줄: 사진, 제목, 한 줄 설명, 오른쪽에 상태 글 (프로필 화면에서 쓴다)
export default function MiniTour({ t, sub, tag, tagTone }: { t: Tour; sub: string; tag?: string; tagTone?: 'ok' | 'wait' }) {
  const router = useRouter();
  return (
    <Pressable style={s.row} onPress={() => go(router, { pathname: '/tour/[id]', params: { id: t.id } })} accessibilityRole="button">
      <View style={[s.thumb, { backgroundColor: `hsl(${t.hue},45%,86%)` }]}>{!!t.photos[0] && <Image source={{ uri: photoUrl(t.photos[0]) }} style={{ flex: 1 }} />}</View>
      <View style={{ flex: 1 }}>
        <Text style={s.title} numberOfLines={1}>{t.title}</Text>
        <Text style={s.sub} numberOfLines={1}>{sub}</Text>
      </View>
      {!!tag && <Text style={[s.tag, tagTone === 'ok' ? s.ok : s.wait]}>{tag}</Text>}
    </Pressable>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16 },
  thumb: { width: 56, height: 56, borderRadius: 10, overflow: 'hidden' },
  title: { fontSize: 15, fontWeight: '800', color: C.text },
  sub: { fontSize: 13, color: C.sub, marginTop: 2 },
  tag: { fontSize: 13, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, overflow: 'hidden' },
  ok: { color: C.bizText, backgroundColor: C.bizSoft },
  wait: { color: C.gold, backgroundColor: C.goldSoft },
});
