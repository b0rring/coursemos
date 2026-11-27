import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Toast from '../components/Toast';
import { useAuth } from '../lib/auth';
import { C } from '../lib/theme';

// 둘러보기는 로그인 없이 되고, 투어 등록과 신청만 로그인이 필요하다. 로그인·가입은 프로필 탭에서 연다.
export default function Root() {
  const { ready } = useAuth();
  if (!ready) return null;
  return (
    <>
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
    </>
  );
}
