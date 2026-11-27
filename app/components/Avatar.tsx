import { Ionicons } from '@expo/vector-icons';
import { Image } from 'react-native';
import { photoUrl } from '../lib/net';
import { C } from '../lib/theme';

// 프로필 사진. 없으면 기본 사람 모양.
export default function Avatar({ uri, size }: { uri?: string; size: number }) {
  return uri ? (
    <Image source={{ uri: photoUrl(uri) }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.line }} />
  ) : (
    <Ionicons name="person-circle" size={size} color={C.sub} />
  );
}
