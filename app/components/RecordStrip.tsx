import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { photoUrl } from '../lib/net';
import { C, PAGE } from '../lib/theme';
import type { TravelRecord } from '../lib/types';

// 프로필에 보이는 여행 기록: 시군구 칸에 채운 사진을 옆으로 넘겨 본다. 누르면 지도로 간다.
export default function RecordStrip({ recs, onMap }: { recs: TravelRecord[]; onMap: () => void }) {
  if (!recs.length)
    return (
      <Pressable style={s.empty} onPress={onMap} accessibilityRole="button">
        <Text style={s.emptyText}>아직 여행 기록이 없어요. 지도에서 시군구 칸에 사진을 채워 보세요</Text>
      </Pressable>
    );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.row}>
      {recs.map((r) => (
        <Pressable key={r.id} style={s.cell} onPress={onMap} accessibilityRole="button" accessibilityLabel={`${r.sido} ${r.sigungu}`}>
          <Image source={{ uri: photoUrl(r.photo) }} style={StyleSheet.absoluteFill} resizeMode="cover" />
          <View style={s.shade} />
          <Text style={s.name} numberOfLines={1}>{r.sido} {r.sigungu.replace(/(시|군|구)$/, '')}</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: PAGE },
  cell: { width: 104, height: 104, borderRadius: 14, overflow: 'hidden', backgroundColor: C.mainSoft, justifyContent: 'flex-end', padding: 8 },
  shade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 40, backgroundColor: 'rgba(24,20,31,0.45)' },
  name: { color: '#fff', fontSize: 12, fontWeight: '800' },
  empty: { marginHorizontal: PAGE, padding: 18, borderRadius: 16, backgroundColor: C.mainSoft },
  emptyText: { fontSize: 14, color: C.sub, textAlign: 'center' },
});
