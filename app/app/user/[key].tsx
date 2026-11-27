import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import PostCard from '../../components/PostCard';
import ProfileHead from '../../components/ProfileHead';
import TourCard from '../../components/TourCard';
import { usePeople } from '../../lib/people';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

// 다른 사람이 보는 프로필: 이름, 사진, 소개글, 등급, 숫자, 받은 후기, 그 사람의 투어와 포스트. 이메일 같은 개인정보와 신청 내역은 없다.
export default function User() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const p = usePeople().find((x) => x.key === key);
  if (!p) return <Text style={{ padding: PAGE }}>사람을 찾을 수 없어요</Text>;

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: p.name,
          headerBackTitle: '뒤로',
          headerRight: () => (
            <Pressable onPress={() => reportTarget('user', p.key)} hitSlop={10} accessibilityRole="button" accessibilityLabel="신고">
              <Ionicons name="flag-outline" size={22} color={C.sub} />
            </Pressable>
          ),
        }}
      />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ paddingBottom: 40 }}>
        <ProfileHead p={p} />
        <Text style={s.h2}>연 투어 {p.tours.length}</Text>
        <View style={{ paddingHorizontal: PAGE, gap: 12 }}>{p.tours.map((t) => <TourCard key={t.id} t={t} />)}</View>
        <Text style={s.h2}>포스트 {p.posts.length}</Text>
        {p.posts.map((x) => <PostCard key={x.id} p={x} />)}
        {!p.posts.length && <Text style={[s.meta, { paddingHorizontal: PAGE }]}>아직 쓴 포스트가 없어요</Text>}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  meta: { fontSize: 15, color: C.sub },
  h2: { fontSize: 18, fontWeight: '800', color: C.text, padding: PAGE, paddingBottom: 8 },
});
