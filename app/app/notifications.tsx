import { Ionicons } from '@expo/vector-icons';
import { Stack, useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../lib/auth';
import { readAll, useNotes } from '../lib/notify';
import { ago } from '../lib/posts';
import { C, PAGE } from '../lib/theme';

// 알림 목록: 신청이 들어왔을 때, 확정됐을 때, 새 메시지, 후기, 공감
export default function Notifications() {
  const router = useRouter();
  const { user } = useAuth();
  const notes = useNotes();

  // 화면을 열고 나면 읽은 것으로 바꾼다 (이번에 본 새 알림은 이 화면에서 아직 굵게 보인다)
  useFocusEffect(useCallback(() => () => void (user && readAll()), [user]));

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '알림', headerBackTitle: '뒤로' }} />
      <FlatList
        style={{ backgroundColor: C.bg }}
        data={notes}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="notifications-off-outline" size={44} color={C.sub} />
            <Text style={s.emptyText}>{user ? '아직 알림이 없어요' : '로그인하면 신청과 메시지 알림을 받아요'}</Text>
          </View>
        }
        renderItem={({ item: n }) => (
          <Pressable style={[s.row, !n.read && s.unread]} onPress={() => n.link && router.push(n.link as never)} accessibilityRole="button">
            <Ionicons name={n.link.startsWith('/chat') ? 'chatbubble-ellipses-outline' : 'notifications-outline'} size={24} color={C.main} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[s.text, !n.read && { fontWeight: '800' }]}>{n.text}</Text>
              <Text style={s.time}>{ago(n.at)}</Text>
            </View>
          </Pressable>
        )}
      />
    </>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: PAGE, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
  unread: { backgroundColor: C.mainSoft },
  text: { fontSize: 15, lineHeight: 21, color: C.text },
  time: { fontSize: 12, color: C.sub },
  empty: { alignItems: 'center', gap: 10, padding: 40, marginTop: 40 },
  emptyText: { fontSize: 15, color: C.sub, textAlign: 'center' },
});
