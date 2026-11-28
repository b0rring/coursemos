import { useRouter } from 'expo-router';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tour, when, won } from '../lib/data';
import { go } from '../lib/nav';
import { photoUrl } from '../lib/net';
import { tourKey, usePeople } from '../lib/people';
import { C } from '../lib/theme';
import CosmosBadge from './CosmosBadge';
import FavButton from './FavButton';

// 투어 한 줄 카드: 왼쪽에 사진, 오른쪽에 지역, 기간, 제목, 진행자와 금액 (투어 1회 금액)
export default function TourCard({ t, thumb = 92 }: { t: Tour; thumb?: number }) {
  const router = useRouter();
  const pop = usePeople().find((p) => p.key === tourKey(t))?.popularity ?? 0;
  const date = when(t);
  return (
    <Pressable style={s.card} onPress={() => go(router, { pathname: '/tour/[id]', params: { id: t.id } })} accessibilityRole="button">
      <View style={[s.photo, { width: thumb, height: thumb, backgroundColor: `hsl(${t.hue},45%,86%)` }]}>
        {!!t.photos[0] && <Image source={{ uri: photoUrl(t.photos[0]) }} style={{ flex: 1 }} />}
        <FavButton id={t.id} size={16} style={{ position: 'absolute', top: 4, right: 4 }} />
      </View>
      <View style={s.body}>
        <View style={s.top}>
          <Text style={s.region} numberOfLines={1}>{t.region}  {t.days}</Text>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {t.closed && <Text style={s.closed}>마감</Text>}
            {t.business && <Text style={s.biz}>사업자</Text>}
          </View>
        </View>
        <Text style={s.title} numberOfLines={2}>{t.title}</Text>
        {!!date && <Text style={s.date}>{date}</Text>}
        <View style={s.bottom}>
          <View style={s.host}>
            <CosmosBadge popularity={pop} size={18} />
            <Text style={s.hostName} numberOfLines={1}>{t.host}</Text>
          </View>
          <Text style={s.price}>{won(t.price)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', gap: 12, padding: 12, backgroundColor: C.card, borderRadius: 18, borderWidth: 1, borderColor: C.line },
  photo: { borderRadius: 12, overflow: 'hidden' },
  body: { flex: 1, minWidth: 0, gap: 4 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  region: { flexShrink: 1, fontSize: 13, fontWeight: '800', color: C.main },
  biz: { fontSize: 11, fontWeight: '800', color: C.bizText, backgroundColor: C.bizSoft, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  closed: { fontSize: 11, fontWeight: '800', color: C.warnText, backgroundColor: C.warnSoft, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  title: { fontSize: 16, fontWeight: '800', lineHeight: 22, color: C.text },
  date: { fontSize: 13, color: C.sub },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', gap: 8 },
  host: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  hostName: { fontSize: 13, color: C.sub, flexShrink: 1 },
  price: { fontSize: 16, fontWeight: '900', color: C.text },
});
