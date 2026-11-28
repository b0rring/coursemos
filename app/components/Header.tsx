import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../lib/theme';

// 안쪽 화면 맨 위 줄: 뒤로 가기, 제목, 오른쪽 버튼 (코스모스 디자인의 56px 흰 헤더)
export default function Header({ title, right, onBack, border = true }: { title?: string; right?: React.ReactNode; onBack?: () => void; border?: boolean }) {
  const router = useRouter();
  const top = useSafeAreaInsets().top;
  return (
    <View style={[s.bar, { paddingTop: top, height: 56 + top }, border && s.border]}>
      <Pressable style={s.btn} onPress={onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/')))} accessibilityRole="button" accessibilityLabel="뒤로">
        <Ionicons name="chevron-back" size={26} color={C.text} />
      </Pressable>
      <Text style={s.title} numberOfLines={1}>{title}</Text>
      {right}
    </View>
  );
}

// 헤더 오른쪽의 작은 아이콘 버튼 (신고 깃발 같은 것)
export const HeaderIcon = ({ name, label, onPress }: { name: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) => (
  <Pressable style={s.btn} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <Ionicons name={name} size={22} color={C.sub} />
  </Pressable>
);

const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, backgroundColor: C.card },
  border: { borderBottomWidth: 1, borderBottomColor: C.line },
  btn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 18, fontWeight: '900', color: C.text },
});
