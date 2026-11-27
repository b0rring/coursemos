import { useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

// 사진 여러 장을 옆으로 넘겨 보는 부분. 좌측 상단에 "1/2"처럼 몇 번째인지 보여 주고, 우측 상단에는 label(글 종류)을 둔다.
// 사진이 없으면 hue 색 바탕만 보인다.
export default function PhotoPager({ photos, hue, label }: { photos: string[]; hue: number; label?: string }) {
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const h = (width * 5) / 4; // 4:5 세로 비율

  return (
    <View style={{ width, height: h, backgroundColor: `hsl(${hue},45%,82%)` }}>
      {photos.length > 0 && (
        <FlatList
          data={photos}
          keyExtractor={(u, n) => u + n}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => <Image source={{ uri: item }} style={{ width, height: h }} resizeMode="cover" />}
        />
      )}
      {photos.length > 1 && (
        <View pointerEvents="none" style={[s.tag, { left: 12 }]}>
          <Text style={s.tagText}>{i + 1}/{photos.length}</Text>
        </View>
      )}
      {!!label && (
        <View pointerEvents="none" style={[s.tag, { right: 12 }]}>
          <Text style={s.tagText}>{label}</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  tag: { position: 'absolute', top: 12, backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  tagText: { fontSize: 13, fontWeight: '800', color: '#fff' },
});
