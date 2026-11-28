import { Stack } from 'expo-router';
import { Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Toast from '../components/Toast';
import { useAuth } from '../lib/auth';
import { useLastPos } from '../lib/lastpos';
import { C } from '../lib/theme';

// 둘러보기는 로그인 없이 되고, 투어 등록과 신청만 로그인이 필요하다. 로그인·가입은 프로필 탭에서 연다.
export default function Root() {
  const { ready } = useAuth();
  useLastPos();
  if (!ready) return null;
  const shell = Platform.OS === 'web' ? { flex: 1, width: '100%' as const, maxWidth: 430, alignSelf: 'center' as const, overflow: 'hidden' as const, borderLeftWidth: 1, borderRightWidth: 1, borderColor: C.line } : { flex: 1 };
  return (
    <View style={{ flex: 1, backgroundColor: Platform.OS === 'web' ? '#EDE8F5' : C.bg }}>
      <View style={shell}>
      <StatusBar style="dark" />
      <Toast />
      {/* 헤더는 화면마다 켜는데, 투명하게 두면 첫 요소가 헤더 밑에 깔려 가려져서 색을 채운 불투명 헤더로 둔다 */}
      <Stack
        screenOptions={{
          headerShown: false,
          headerTransparent: false,
          headerBlurEffect: 'none',
          headerStyle: { backgroundColor: C.card },
          headerTintColor: C.text,
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: C.bg },
        }}
      />
      </View>
    </View>
  );
}
