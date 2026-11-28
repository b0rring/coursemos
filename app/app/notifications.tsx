import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import Header from '../components/Header';
import { useAuth } from '../lib/auth';
import { go } from '../lib/nav';
import { readAll, useNotes } from '../lib/notify';
import { ago } from '../lib/posts';
import { C, PAGE } from '../lib/theme';

// 알림이 어떤 일인지 한 글자로: 신청, 확정, 채팅, 공감, 꽃잎
const mark = (link: string, text: string) =>
  link.startsWith('/chat') ? '채' : link.startsWith('/post') ? '공' : link.startsWith('/ranking') ? '잎' : text.includes('확정') ? '확' : '신';

// 알림 목록: 신청이 들어왔을 때, 확정됐을 때, 새 메시지, 후기, 공감
export default function Notifications() {
  const router = useRouter();
  const { user } = useAuth();
  const notes = useNotes();

  // 화면을 열고 나면 읽은 것으로 바꾼다 (이번에 본 새 알림은 이 화면에서 아직 흰 바탕에 점이 보인다)
  useFocusEffect(useCallback(() => () => void (user && readAll()), [user]));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="알림" />
      <FlatList
        data={notes}
        keyExtractor={(n) => n.id}
        ListEmptyComponent={
          <View style={s.empty}>
            <Ionicons name="notifications-off-outline" size={44} color={C.sub} />
            <Text style={s.emptyText}>{user ? '아직 알림이 없어요' : '로그인하면 신청과 메시지 알림을 받아요'}</Text>
          </View>
        }
        renderItem={({ item: n }) => (
          <Pressable style={[s.row, { backgroundColor: n.read ? C.bg : '#fff' }]} onPress={() => n.link && go(router, n.link as never)} accessibilityRole="button">
            <View style={s.mark}><Text style={s.markText}>{mark(n.link, n.text)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={s.text}>{n.text}</Text>
              <Text style={s.time}>{ago(n.at)}</Text>
            </View>
            <View style={[s.dot, !n.read && { backgroundColor: C.main }]} />
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 16, paddingHorizontal: PAGE, borderBottomWidth: 1, borderBottomColor: C.line },
  mark: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' },
  markText: { fontSize: 14, fontWeight: '900', color: C.mainDeep },
  text: { fontSize: 15, fontWeight: '700', lineHeight: 22, color: C.text },
  time: { fontSize: 12, color: C.sub, marginTop: 3 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 8 },
  empty: { alignItems: 'center', gap: 10, padding: 40, marginTop: 40 },
  emptyText: { fontSize: 15, color: C.sub, textAlign: 'center' },
});
