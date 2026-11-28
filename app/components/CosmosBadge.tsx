import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import { levelOf } from '../lib/badge';

// 코스모스 꽃 뱃지: 잎 8장 중 petals장만 등급 색으로 채우고 나머지는 연한 회보라로 비워 둔다. center로 꽃술 색을 바꾼다.
export function Cosmos({ petals, color, size = 28, center = '#fff' }: { petals: number; color: string; size?: number; center?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {Array.from({ length: 8 }, (_, i) => (
        <Ellipse key={i} cx={12} cy={6} rx={2.4} ry={4.4} transform={`rotate(${i * 45} 12 12)`} fill={i < petals ? color : '#E2DCEC'} />
      ))}
      <Circle cx={12} cy={12} r={2.6} fill={center} />
    </Svg>
  );
}

// 인기도로 등급을 구해 꽃을 보여 준다
export default function CosmosBadge({ popularity, size = 24 }: { popularity: number; size?: number }) {
  const lv = levelOf(popularity);
  return (
    <View style={s.row} accessibilityLabel={`${lv.name}${lv.verified ? ' 인증' : ''}`}>
      <Cosmos petals={lv.petals} color={lv.color} size={size} />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
});
