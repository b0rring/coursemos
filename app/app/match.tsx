import { useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import Header from '../components/Header';
import MatchPanel from '../components/MatchPanel';
import { C, PAGE } from '../lib/theme';

export default function Match() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="AI 투어 추천" />
      <ScrollView contentContainerStyle={{ padding: PAGE, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <MatchPanel initial={q ?? ''} />
      </ScrollView>
    </View>
  );
}
