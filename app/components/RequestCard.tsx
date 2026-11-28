import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { go } from '../lib/nav';
import { photoUrl } from '../lib/net';
import { ago } from '../lib/posts';
import type { TravelRequest } from '../lib/types';
import { C } from '../lib/theme';

export const dateText = (d: string) => (d ? `${Number(d.slice(5, 7))}월 ${Number(d.slice(8, 10))}일` : '날짜 미정');
export const timeText = (r: TravelRequest) => (r.timeFrom && r.timeTo ? `${r.timeFrom}~${r.timeTo}` : '시간 상관없음');
export const budgetText = (n: number) => (n > 0 ? `1인 ${n.toLocaleString('ko-KR')}원` : '예산 상관없음');

// 코스 구인글 카드: 어디로 가는지, 언제, 몇 명, 예산과 제목
export default function RequestCard({ r }: { r: TravelRequest }) {
  const router = useRouter();
  return (
    <Pressable style={s.card} onPress={() => go(router, { pathname: '/request/[id]', params: { id: r.id } })} accessibilityRole="button">
      <View style={s.top}>
        <View style={s.region}><Ionicons name="location-outline" size={14} color={C.mainDeep} /><Text style={s.regionText}>{r.region}</Text></View>
        <Text style={[s.state, r.closed && s.stateOff]}>{r.closed ? '마감' : '구하는 중'}</Text>
      </View>
      <Text style={s.title} numberOfLines={2}>{r.title}</Text>
      <Text style={s.body} numberOfLines={2}>{r.body}</Text>
      <View style={s.meta}>
        <Text style={s.chip}>{dateText(r.date)}</Text>
        <Text style={s.chip}>{r.days}</Text>
        {!!r.timeFrom && <Text style={s.chip}>{timeText(r)}</Text>}
        <Text style={s.chip}>{r.people}명</Text>
        <Text style={s.chip}>{budgetText(r.budget)}</Text>
      </View>
      {r.photos.length > 0 && (
        <View style={s.photos}>
          {r.photos.slice(0, 3).map((u) => <Image key={u} source={{ uri: photoUrl(u) }} style={s.thumb} />)}
          {r.photos.length > 3 && <Text style={s.more}>+{r.photos.length - 3}</Text>}
        </View>
      )}
      <Text style={s.foot}>{r.owner}, {ago(r.at)}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: '#fff', borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 16, gap: 8, marginHorizontal: 20, marginBottom: 12 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  region: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.mainSoft, paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  regionText: { fontSize: 12, fontWeight: '800', color: C.mainDeep },
  state: { fontSize: 12, fontWeight: '800', color: C.bizText, backgroundColor: C.bizSoft, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  stateOff: { color: C.sub, backgroundColor: C.soft2 },
  title: { fontSize: 17, fontWeight: '800', lineHeight: 23, color: C.text },
  body: { fontSize: 14, lineHeight: 21, color: C.body },
  meta: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { fontSize: 12, fontWeight: '700', color: C.body, backgroundColor: C.bg, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: 'hidden' },
  photos: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  thumb: { width: 64, height: 64, borderRadius: 10, backgroundColor: C.soft2 },
  more: { fontSize: 13, fontWeight: '800', color: C.sub },
  foot: { fontSize: 12, color: C.sub },
});
