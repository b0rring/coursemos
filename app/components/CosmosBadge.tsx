import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Ellipse } from 'react-native-svg';
import { levelOf } from '../lib/badge';
import { C } from '../lib/theme';

// 코스모스 꽃 뱃지: 잎 8장 중 petals장만 등급 색으로 채우고 나머지는 비워 둔다
export function Cosmos({ petals, color, size = 28 }: { petals: number; color: string; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {Array.from({ length: 8 }, (_, i) => (
        <Ellipse
          key={i}
          cx={20}
          cy={9}
          rx={5.2}
          ry={9}
          transform={`rotate(${i * 45} 20 20)`}
          fill={i < petals ? color : '#F1F3F6'}
          stroke={i < petals ? color : '#D5D9DF'}
          strokeWidth={1}
        />
      ))}
      <Circle cx={20} cy={20} r={4.5} fill="#F5C542" />
    </Svg>
  );
}

// 인기도로 등급을 구해 꽃과 "N잎"을 보여 준다. 인증(5잎 이상)이면 방패 표시가 붙는다.
export default function CosmosBadge({ popularity, size = 24, text = true }: { popularity: number; size?: number; text?: boolean }) {
  const lv = levelOf(popularity);
  return (
    <View style={s.row} accessibilityLabel={`${lv.name} 코스모스 등급`}>
      <Cosmos petals={lv.petals} color={lv.color} size={size} />
      {text && <Text style={[s.text, { color: lv.color }]}>{lv.name}</Text>}
      {text && lv.verified && <Ionicons name="shield-checkmark" size={Math.round(size * 0.6)} color={lv.color} />}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  text: { fontSize: 13, fontWeight: '900', color: C.sub },
});
