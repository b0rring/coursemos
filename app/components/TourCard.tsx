import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '../lib/theme';
import { Tour, won } from '../lib/data';

function Meta({ icon, text }: { icon: keyof typeof Ionicons.glyphMap; text: string }) {
  return (
    <View style={s.meta}>
      <Ionicons name={icon} size={16} color={C.sub} />
      <Text style={s.metaText}>{text}</Text>
    </View>
  );
}

export default function TourCard({ t }: { t: Tour }) {
  return (
    <Link href={{ pathname: '/tour/[id]', params: { id: t.id } }} asChild>
      <Pressable style={s.card} accessibilityRole="button">
        <View style={[s.photo, { backgroundColor: `hsl(${t.hue},45%,82%)` }]}>{!!t.photo && <Image source={{ uri: t.photo }} style={{ flex: 1 }} />}</View>
        <View style={s.body}>
          <View style={s.row}>
            <Ionicons name="location" size={16} color={C.main} />
            <Text style={s.region}>{t.region}</Text>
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
          </View>
          <Meta icon="person-circle-outline" text={t.host} />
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
  title: { fontSize: 18, fontWeight: '800', color: C.text },
  price: { fontSize: 17, fontWeight: '800', color: C.text },
  metas: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 14, rowGap: 4 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 14, color: C.sub },
});
