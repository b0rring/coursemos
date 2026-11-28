import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { isVideo, photoUrl } from '../lib/net';
import { C } from '../lib/theme';

// 동영상 한 칸. 누르면 재생 막대가 나온다.
function Clip({ uri, width, height }: { uri: string; width: number; height: number }) {
  const player = useVideoPlayer(photoUrl(uri));
  return <VideoView player={player} style={{ width, height, backgroundColor: '#000' }} contentFit="contain" nativeControls />;
}

// 사진(과 동영상) 여러 개를 옆으로 넘겨 보는 부분. 좌측 상단에 "1/2"처럼 몇 번째인지 보여 주고,
// 우측 상단에는 label(글 종류)이나 사업자 표시를 둔다. 사진이 없으면 hue 색 바탕만 보인다.
export default function PhotoPager({ photos, hue, label, biz, ratio = 5 / 4, inset = 0, height }: { photos: string[]; hue: number; label?: string; biz?: boolean; ratio?: number; inset?: number; height?: number }) {
  const width = useWindowDimensions().width - inset; // inset: 카드 안에 넣을 때 양옆 여백만큼 좁힌다
  const [i, setI] = useState(0);
  const h = height ?? width * ratio;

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
          renderItem={({ item }) => (isVideo(item) ? <Clip uri={item} width={width} height={h} /> : <Image source={{ uri: photoUrl(item) }} style={{ width, height: h }} resizeMode="cover" />)}
        />
      )}
      {photos.length > 1 && (
        <View pointerEvents="none" style={[s.tag, s.count]}>
          <Text style={s.tagText}>{i + 1} / {photos.length}</Text>
        </View>
      )}
      {!!label && (
        <View pointerEvents="none" style={[s.tag, { right: 12, top: 12 }]}>
          <Text style={s.tagText}>{label}</Text>
        </View>
      )}
      {!!biz && (
        <View pointerEvents="none" style={[s.tag, s.biz, { left: 14, bottom: 34 }]}>
          <Ionicons name="shield-checkmark" size={14} color="#fff" />
          <Text style={s.tagText}>사업자</Text>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  tag: { position: 'absolute', backgroundColor: 'rgba(24,20,31,0.72)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  count: { right: 14, bottom: 34 },
  biz: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: C.biz },
  tagText: { fontSize: 13, fontWeight: '800', color: '#fff' },
});
