import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Avatar from '../../components/Avatar';
import CosmosBadge from '../../components/CosmosBadge';
import TabHeader, { IconButton } from '../../components/TabHeader';
import { useAuth } from '../../lib/auth';
import { useRooms } from '../../lib/chat';
import { go } from '../../lib/nav';
import { usePeople } from '../../lib/people';
import { ago } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

export default function Chats() {
  const router = useRouter();
  const { user } = useAuth();
  const rooms = useRooms();
  const people = usePeople();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');

  const list = [...rooms]
    .sort((a, b) => (b.msgs[b.msgs.length - 1]?.at ?? 0) - (a.msgs[a.msgs.length - 1]?.at ?? 0))
    .filter((r) => !q.trim() || (r.withName + r.tourTitle + r.msgs.map((m) => m.text).join(' ')).includes(q.trim()));

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TabHeader title="채팅">
        {!!user && <IconButton name={open ? 'close' : 'search'} label={open ? '검색 닫기' : '채팅 검색'} onPress={() => (setOpen(!open), setQ(''))} />}
      </TabHeader>
      {open && (
        <View style={s.searchWrap}>
          <View style={s.search}>
            <Ionicons name="search" size={18} color={C.sub} />
            <TextInput style={s.input} placeholder="이름, 투어, 메시지 검색" placeholderTextColor={C.sub} value={q} onChangeText={setQ} autoFocus returnKeyType="search" />
          </View>
        </View>
      )}
      {!user ? (
        <View style={s.empty}>
          <Ionicons name="chatbubble-outline" size={48} color={C.sub} />
          <Text style={s.emptyText}>로그인하면 투어 진행자와 대화할 수 있어요</Text>
          <Pressable style={s.go} onPress={() => go(router, '/login')} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(r) => r.id}
          renderItem={({ item: r }) => {
            const last = r.msgs[r.msgs.length - 1];
            const who = people.find((p) => p.key === r.withId);
            return (
              <Pressable style={s.row} onPress={() => go(router, { pathname: '/chat/[id]', params: { id: r.id } })} accessibilityRole="button">
                <Avatar uri={who?.avatar} name={r.withName} size={52} />
                <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                  <View style={s.between}>
                    <View style={s.nameRow}>
                      <Text style={s.name} numberOfLines={1}>{r.withName}</Text>
                      <CosmosBadge popularity={who?.popularity ?? 0} size={16} />
                    </View>
                    {!!last && <Text style={s.time}>{ago(last.at)}</Text>}
                  </View>
                  {!!r.tourTitle && <Text style={s.tour} numberOfLines={1}>{r.tourTitle}</Text>}
                  <View style={s.between}>
                    <View style={s.lastRow}>
                      {!!last?.warn && <Text style={s.warn}>주의</Text>}
                      <Text style={[s.last, r.unread > 0 && s.lastNew]} numberOfLines={1}>{last ? last.text : '대화를 시작해 보세요'}</Text>
                    </View>
                    {r.unread > 0 && <View style={s.badge}><Text style={s.badgeText}>{r.unread > 99 ? '99+' : r.unread}</Text></View>}
                  </View>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={s.empty}>
              <Ionicons name="chatbubble-outline" size={48} color={C.sub} />
              <Text style={s.emptyText}>{q.trim() ? '찾는 대화가 없어요' : '투어 화면의 문의하기로 새 대화를 시작해요'}</Text>
            </View>
          }
          ListFooterComponent={<Text style={s.foot}>{rooms.length ? '투어 화면의 문의하기로 새 대화를 시작해요' : ''}</Text>}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  searchWrap: { paddingHorizontal: PAGE, paddingBottom: 10 },
  search: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderWidth: 1.5, borderColor: C.chip, borderRadius: 14, paddingHorizontal: 14 },
  input: { flex: 1, minWidth: 0, fontSize: 15, color: C.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: PAGE, borderBottomWidth: 1, borderBottomColor: C.line },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5, flexShrink: 1 },
  name: { fontSize: 16, fontWeight: '800', color: C.text, flexShrink: 1 },
  time: { fontSize: 12, color: C.sub },
  tour: { fontSize: 12, fontWeight: '700', color: C.main },
  lastRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1, minWidth: 0 },
  warn: { fontSize: 11, fontWeight: '800', color: C.warnText, backgroundColor: C.warnSoft, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  last: { flexShrink: 1, fontSize: 14, color: C.body },
  lastNew: { color: C.text, fontWeight: '800' },
  badge: { minWidth: 20, height: 20, borderRadius: 10, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  badgeText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  foot: { textAlign: 'center', fontSize: 13, color: C.sub, marginTop: 18, marginBottom: 30 },
  empty: { alignItems: 'center', gap: 12, padding: 40, marginTop: 40 },
  emptyText: { fontSize: 15, color: C.sub, textAlign: 'center' },
  go: { height: 52, borderRadius: 14, backgroundColor: C.main, paddingHorizontal: 32, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 16, fontWeight: '800' },
});
