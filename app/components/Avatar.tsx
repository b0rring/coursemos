import { Image, Text, View } from 'react-native';
import { photoUrl } from '../lib/net';
import { C } from '../lib/theme';

// 프로필 사진. 사진이 없으면 이름 첫 글자를 연보라 원에 보여 준다.
export default function Avatar({ uri, size, name = '' }: { uri?: string; size: number; name?: string }) {
  if (uri) return <Image source={{ uri: photoUrl(uri) }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.line }} />;
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: C.mainDeep, fontWeight: '900', fontSize: Math.round(size * 0.42) }}>{name.trim().charAt(0).toUpperCase() || '?'}</Text>
    </View>
  );
}
