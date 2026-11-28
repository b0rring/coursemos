import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { useAuth } from '../lib/auth';
import { toggleFav, useFavs } from '../lib/data';
import { go } from '../lib/nav';
import { C } from '../lib/theme';

// 찜 하트: 누르면 찜하고 다시 누르면 푼다. 찜은 투어의 인기 점수에 들어간다.
export default function FavButton({ id, size = 22, style }: { id: string; size?: number; style?: object }) {
  const router = useRouter();
  const { user } = useAuth();
  const on = useFavs().includes(id);
  return (
    <Pressable
      style={[{ width: size + 14, height: size + 14, borderRadius: (size + 14) / 2, backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center' }, style]}
      onPress={() => (user ? toggleFav(id).catch(() => {}) : go(router, '/login'))}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={on ? '찜 취소' : '찜하기'}
      accessibilityState={{ selected: on }}
    >
      <Ionicons name={on ? 'heart' : 'heart-outline'} size={size} color={on ? '#E8457D' : C.sub} />
    </Pressable>
  );
}
