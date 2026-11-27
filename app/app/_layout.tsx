import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../lib/auth';

// 둘러보기는 로그인 없이 되고, 투어 등록과 신청만 로그인이 필요하다. 로그인·가입은 프로필 탭에서 연다.
export default function Root() {
  const { ready } = useAuth();
  if (!ready) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
