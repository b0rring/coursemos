import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { levelOf } from '../lib/badge';
import { C } from '../lib/theme';
import { tourKey, usePeople } from '../lib/people';
import { Tour, useReviews, won } from '../lib/data';

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={s.meta}>
      <Ionicons name={icon} size={16} color={C.sub} />
      <Text style={s.metaText}>{text}</Text>
    </View>
  );
}

export default function TourCard({ t }: { t: Tour }) {
  const rs = useReviews().filter((r) => r.tourId === t.id);
  const avg = rs.length ? (rs.reduce((a, r) => a + r.rating, 0) / rs.length).toFixed(1) : '';
  const lv = levelOf(usePeople().find((p) => p.key === tourKey(t))?.popularity ?? 0);
  return (
    <Link href={{ pathname: '/tour/[id]', params: { id: t.id } }} asChild>
      <Pressable style={s.card} accessibilityRole="button">
        <View style={[s.photo, { backgroundColor: `hsl(${t.hue},45%,82%)` }]}>{!!t.photos[0] && <Image source={{ uri: t.photos[0] }} style={{ flex: 1 }} />}</View>
        <View style={s.body}>
          <View style={s.row}>
            <Ionicons name="location" size={16} color={C.main} />
            <Text style={s.region}>{t.region}</Text>
            {t.type === 'consult' && (
              <View style={s.consult}>
                <Ionicons name="chatbubbles" size={13} color="#5B3FD0" />
                <Text style={s.consultText}>컨설팅</Text>
              </View>
            )}
            {t.business && (
              <View style={s.biz}>
                <Ionicons name="shield-checkmark" size={13} color={C.biz} />
                <Text style={s.bizText}>사업자</Text>
              </View>
            )}
          </View>
          <Text style={s.title} numberOfLines={2}>{t.title}</Text>
          <Text style={s.price}>{won(t.price)}</Text>
          <View style={s.metas}>
            <Meta icon="time-outline" text={t.days} />
            <Meta icon="people-outline" text={`최대 ${t.capacity}명`} />
            <Meta icon="flame-outline" text={`인기도 ${t.popularity}`} />
            {t.stops.length > 0 && <Meta icon="trail-sign-outline" text={`코스 ${t.stops.length}곳`} />}
          </View>
          <Meta icon="person-circle-outline" text={`${t.host}, ${lv.name}`} />
          {!!avg && <Meta icon="star" text={`${avg} (${rs.length})`} />}
        </View>
      </Pressable>
    </Link>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  photo: { height: 120 },
  body: { padding: 14, gap: 5 },
  row: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  region: { fontSize: 14, fontWeight: '700', color: C.main, marginRight: 4 },
  biz: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: C.bizSoft, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  bizText: { fontSize: 12, fontWeight: '800', color: C.biz },
  consult: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#EFE9FD', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  consultText: { fontSize: 12, fontWeight: '800', color: '#5B3FD0' },
  title: { fontSize: 18, fontWeight: '800', color: C.text },
  price: { fontSize: 17, fontWeight: '800', color: C.text },
  metas: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 14, color: C.sub },
});
