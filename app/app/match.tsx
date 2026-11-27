import { Stack } from 'expo-router';
import { ScrollView } from 'react-native';
import MatchPanel from '../components/MatchPanel';
import { C, PAGE } from '../lib/theme';

export default function Match() {
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'AI 투어 추천', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE }} keyboardShouldPersistTaps="handled">
        <MatchPanel />
      </ScrollView>
    </>
  );
}
