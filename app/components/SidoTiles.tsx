import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SIDO } from '../lib/regions';
import { C } from '../lib/theme';

// 하얀 지도 위쪽: 시도 17곳을 우리나라 모양대로 놓은 칸. 칸 숫자는 그 지역의 포스트와 여행 기록 수.
export default function SidoTiles({ counts, selected, onPick }: { counts: Record<string, number>; selected?: string; onPick: (sido: string) => void }) {
  return (
    <View style={{ gap: 6 }}>
      {[0, 1, 2, 3, 4].map((row) => (
        <View key={row} style={s.row}>
          {[0, 1, 2, 3].map((col) => {
            const sd = SIDO.find((x) => x.col === col && x.row === row);
            if (!sd) return <View key={col} style={s.slot} />;
            const n = counts[sd.name] ?? 0;
            const on = selected === sd.name;
            return (
              <Pressable key={col} style={[s.slot, s.tile, n > 0 && s.has, on && s.on]} onPress={() => onPick(sd.name)} accessibilityRole="button" accessibilityLabel={`${sd.name} ${n}개`}>
                <Text style={[s.name, on && { color: '#fff' }]}>{sd.name}</Text>
                <Text style={[s.num, on && { color: '#fff' }, n === 0 && !on && { color: C.field }]}>{n}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6 },
  slot: { flex: 1, height: 58 },
  tile: { borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 1 },
  has: { backgroundColor: C.mainSoft, borderColor: C.chip },
  on: { backgroundColor: C.main, borderColor: C.main },
  name: { fontSize: 13, fontWeight: '800', color: C.text },
  num: { fontSize: 15, fontWeight: '900', color: C.main },
});
