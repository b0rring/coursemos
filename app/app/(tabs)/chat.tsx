import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { useRooms } from '../../lib/chat';
import { ago } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

export default function Chats() {
  const top = useSafeAreaInsets().top;
  const router = useRouter();
  const { user } = useAuth();
  const rooms = useRooms();

  return (
    <View style={{ flex: 1, backgroundColor: C.bg, paddingTop: top + 8 }}>
      <Text style={s.h1}>채팅</Text>
      {!user ? (
        <View style={s.empty}>
          <Ionicons name="chatbubbles-outline" size={48} color={C.sub} />
          <Text style={s.emptyText}>로그인하면 투어 진행자와 대화할 수 있어요</Text>
          <Pressable style={s.go} onPress={() => router.push('/login')} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={[...rooms].sort((a, b) => (b.msgs[b.msgs.length - 1]?.at ?? 0) - (a.msgs[a.msgs.length - 1]?.at ?? 0))}
          keyExtractor={(r) => r.id}
          renderItem={({ item: r }) => {
            const last = r.msgs[r.msgs.length - 1];
            return (
              <Pressable style={s.row} onPress={() => router.push({ pathname: '/chat/[id]', params: { id: r.id } })} accessibilityRole="button">
                <Ionicons name="person-circle" size={48} color={C.sub} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.name}>{r.withName}</Text>
                  {!!r.tourTitle && <Text style={s.tour} numberOfLines={1}>{r.tourTitle}</Text>}
                  <Text style={s.last} numberOfLines={1}>{last ? last.text : '대화를 시작해 보세요'}</Text>
                </View>
                {!!last && <Text style={s.time}>{ago(last.at)}</Text>}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons name="chatbubbles-outline" size={48} color={C.sub} />
              <Text style={s.emptyText}>투어 화면의 문의하기로 대화를 시작해요</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  h1: { fontSize: 28, fontWeight: '900', color: C.text, paddingHorizontal: PAGE, marginBottom: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: PAGE, backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line },
  name: { fontSize: 17, fontWeight: '800', color: C.text },
  tour: { fontSize: 13, color: C.main, fontWeight: '700' },
  last: { fontSize: 15, color: C.sub },
  time: { fontSize: 13, color: C.sub },
  empty: { alignItems: 'center', gap: 12, padding: 40, marginTop: 40 },
  emptyText: { fontSize: 16, color: C.sub, textAlign: 'center' },
  go: { minHeight: 52, borderRadius: 14, backgroundColor: C.main, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
