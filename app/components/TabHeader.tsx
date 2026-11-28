import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { go } from '../lib/nav';
import { useNotes } from '../lib/notify';
import { C, PAGE } from '../lib/theme';
import { useAuth } from '../lib/auth';
import { usePeople } from '../lib/people';
import Avatar from './Avatar';
import { Cosmos } from './CosmosBadge';

// 알림 종 (읽지 않은 수 표시)
export function Bell() {
  const router = useRouter();
  const unread = useNotes().filter((n) => !n.read).length;
  return (
    <Pressable style={s.icon} onPress={() => go(router, '/notifications')} accessibilityRole="button" accessibilityLabel={`알림 ${unread}개`}>
      <Ionicons name="notifications-outline" size={24} color={C.text} />
      {unread > 0 && <View style={s.dot}><Text style={s.dotText}>{unread > 9 ? '9+' : unread}</Text></View>}
    </Pressable>
  );
}

export const IconButton = ({ name, label, onPress }: { name: keyof typeof Ionicons.glyphMap; label: string; onPress: () => void }) => (
  <Pressable style={s.icon} onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
    <Ionicons name={name} size={24} color={C.text} />
  </Pressable>
);

// 우측 상단에 고정된 동그란 내 프로필 이미지. 누르면 내 프로필이 열린다.
function Me() {
  const router = useRouter();
  const { user } = useAuth();
  const me = usePeople().find((p) => p.key === user?.id);
  return (
    <Pressable style={s.icon} onPress={() => go(router, user ? '/profile' : '/login')} accessibilityRole="button" accessibilityLabel="내 프로필">
      <Avatar uri={me?.avatar} name={user?.name ?? '나'} size={34} />
    </Pressable>
  );
}

// 탭 화면 맨 위 줄. 제목(또는 cosmos. 로고)은 왼쪽, 아이콘들은 오른쪽 끝.
export default function TabHeader({ title, brand, children }: { title?: string; brand?: boolean; children?: React.ReactNode }) {
  const top = useSafeAreaInsets().top;
  return (
    <View style={[s.row, { marginTop: top }]}>
      {brand ? (
        <View style={s.logo}>
          <Cosmos petals={8} color={C.main} size={28} center="#FFD166" />
          <Text style={s.brand}>coursemos<Text style={{ color: C.main }}>.</Text></Text>
        </View>
      ) : (
        <Text style={s.title}>{title}</Text>
      )}
      <View style={s.right}>{children}<Me /></View>
    </View>
  );
}

const s = StyleSheet.create({
  row: { height: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: PAGE, paddingRight: 8 },
  logo: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brand: { fontSize: 22, fontWeight: '900', letterSpacing: -0.5, color: C.text },
  title: { fontSize: 26, fontWeight: '900', letterSpacing: -0.5, color: C.text },
  right: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  icon: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  dot: { position: 'absolute', top: 6, right: 4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.warn, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  dotText: { color: '#fff', fontSize: 11, fontWeight: '800' },
});
