import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Avatar from '../../components/Avatar';
import CosmosBadge from '../../components/CosmosBadge';
import Header, { HeaderIcon } from '../../components/Header';
import { censor } from '../../lib/censor';
import { ask } from '../../lib/confirm';
import { leaveRoom, markRead, sendMsg, useRooms } from '../../lib/chat';
import { useTours, when, won } from '../../lib/data';
import { go } from '../../lib/nav';
import { usePeople } from '../../lib/people';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

export default function ChatRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const room = useRooms().find((r) => r.id === id);
  const who = usePeople().find((p) => p.key === room?.withId);
  const tour = useTours().find((t) => t.title === room?.tourTitle);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const list = useRef<FlatList>(null);
  const insets = useSafeAreaInsets();
  // 상대의 새 말이 있으면 읽었다고 알린다 (마지막 말이 바뀔 때만)
  const lastId = room?.msgs[room.msgs.length - 1]?.id;
  const needRead = !!room && room.unread > 0;
  useEffect(() => {
    if (id && needRead) markRead(id).catch(() => {});
  }, [id, lastId, needRead]);
  if (!room) return <View style={{ flex: 1, backgroundColor: C.bg }}><Header title="채팅" /><Text style={{ padding: PAGE }}>대화방을 찾을 수 없어요</Text></View>;

  const lastMine = [...room.msgs].reverse().find((m) => m.mine);
  const send = async () => {
    const t = text.trim();
    if (!t) return;
    const bad = censor(t);
    if (bad) return setErr(bad); // 글은 그대로 두고 이유만 보여 준다
    setText('');
    setErr('');
    try {
      await sendMsg(room.id, t);
    } catch (e) {
      setText(t);
      setErr(e instanceof Error ? e.message : '보내지 못했어요');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header border={false} right={
          <View style={{ flexDirection: 'row' }}>
            <HeaderIcon name="flag-outline" label="신고하기" onPress={() => reportTarget('chat', room.id)} />
            <HeaderIcon name="exit-outline" label="채팅 나가기" onPress={async () => { if (await ask('채팅방을 나갈까요?', '내 목록에서만 사라지고, 상대가 다시 말을 걸면 나타나요', '나가기')) { await leaveRoom(room.id).catch(() => {}); router.back(); } }} />
          </View>
        } title="" />
      <View style={s.who}>
        <Pressable style={s.whoRow} onPress={() => go(router, { pathname: '/user/[key]', params: { key: room.withId } })} accessibilityRole="button">
          <Avatar uri={who?.avatar} name={room.withName} size={36} />
          <View>
            <View style={s.nameRow}>
              <Text style={s.name}>{room.withName}</Text>
              <CosmosBadge popularity={who?.popularity ?? 0} size={18} />
            </View>
            <Text style={s.sub}>{who?.tours.length ? '투어 진행자' : '여행자'}</Text>
          </View>
        </Pressable>
        {!!room.tourTitle && (
          <Pressable style={s.tour} disabled={!tour} onPress={() => tour && go(router, { pathname: '/tour/[id]', params: { id: tour.id } })} accessibilityRole="button">
            <View style={[s.thumb, { backgroundColor: `hsl(${tour?.hue ?? 260},45%,86%)` }]} />
            <View style={{ flex: 1 }}>
              <Text style={s.tourTitle} numberOfLines={1}>{room.tourTitle}</Text>
              {!!tour && <Text style={s.tourSub} numberOfLines={1}>{[when(tour), won(tour.price)].filter(Boolean).join('   ')}</Text>}
            </View>
          </Pressable>
        )}
      </View>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={list}
          data={room.msgs}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListHeaderComponent={<Text style={s.notice}>AI가 대화의 안전을 함께 살펴요</Text>}
          ListEmptyComponent={<Text style={s.hint}>궁금한 점을 물어보세요.</Text>}
          renderItem={({ item: m }) => (
            <View style={{ alignItems: m.mine ? 'flex-end' : 'flex-start', gap: 6 }}>
              <View style={[s.bubble, m.mine ? s.mine : s.theirs, !!m.warn && s.warnBubble]}>
                <Text style={[s.text, m.mine && { color: '#fff' }]}>{m.text}</Text>
              </View>
              {m.mine && m.id === lastMine?.id && <Text style={s.read}>{m.read ? '읽음' : '안 읽음'}</Text>}
              {!!m.warn && (
                <View style={s.warn}>
                  <Ionicons name="warning-outline" size={18} color={C.warn} style={{ marginTop: 1 }} />
                  <Text style={s.warnText}><Text style={{ fontWeight: '800', color: C.warnText }}>주의가 필요한 메시지예요.</Text> {m.warn}</Text>
                </View>
              )}
            </View>
          )}
        />
        {room.msgs.length === 0 && (
          <View style={s.rule} accessibilityRole="alert">
            <Ionicons name="car-outline" size={22} color={C.warn} style={{ marginTop: 1 }} />
            <View style={{ flex: 1 }}>
              <Text style={s.ruleTitle}>첫 메시지를 보내기 전에 확인해 주세요</Text>
              <Text style={s.ruleText}>가이드 개인 차량으로 여행객을 태워 이동할 수 없어요. 대가를 받는 자가용 운송은 법(여객자동차운수사업법)으로 금지돼 있어요. 이동은 대중교통, 도보, 택시로 계획해 주세요. 위반 시 투어가 내려가고 계정이 제재될 수 있어요.</Text>
            </View>
          </View>
        )}
        {!!err && <Text style={s.err}>{err}</Text>}
        <View style={[s.bar, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>
          <View style={s.field}>
            <TextInput style={s.input} placeholder="메시지 보내기" placeholderTextColor={C.sub} value={text} onChangeText={setText} onSubmitEditing={send} />
          </View>
          <Pressable style={s.send} onPress={send} accessibilityRole="button" accessibilityLabel="보내기"><Ionicons name="arrow-up" size={22} color="#fff" /></Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const s = StyleSheet.create({
  who: { backgroundColor: C.card, borderBottomWidth: 1, borderBottomColor: C.line, paddingHorizontal: 12, paddingBottom: 10, marginTop: -6 },
  whoRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  name: { fontSize: 16, fontWeight: '900', color: C.text },
  sub: { fontSize: 12, color: C.sub },
  tour: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8, backgroundColor: C.bg, borderRadius: 12, padding: 8, paddingHorizontal: 10 },
  thumb: { width: 40, height: 40, borderRadius: 8 },
  tourTitle: { fontSize: 13, fontWeight: '800', color: C.text },
  tourSub: { fontSize: 12, fontWeight: '600', color: C.sub },
  notice: { alignSelf: 'center', fontSize: 12, color: C.sub, backgroundColor: C.soft2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, overflow: 'hidden', marginBottom: 10 },
  hint: { textAlign: 'center', color: C.sub, fontSize: 15, lineHeight: 22, marginTop: 30 },
  bubble: { maxWidth: '78%', paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: C.main, borderRadius: 18, borderBottomRightRadius: 4 },
  theirs: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: 18, borderBottomLeftRadius: 4 },
  warnBubble: { borderWidth: 1.5, borderColor: '#F2B48D' },
  text: { fontSize: 15, lineHeight: 22, color: C.text },
  warn: { maxWidth: '85%', flexDirection: 'row', gap: 8, backgroundColor: C.warnSoft, borderRadius: 12, padding: 10, paddingHorizontal: 12 },
  warnText: { flex: 1, fontSize: 13, lineHeight: 19, color: '#7C2D12' },
  read: { fontSize: 12, color: C.sub, fontWeight: '700' },
  rule: { flexDirection: 'row', gap: 10, marginHorizontal: 12, marginBottom: 8, padding: 14, borderRadius: 14, backgroundColor: C.warnSoft, borderWidth: 1.5, borderColor: '#F2B48D' },
  ruleTitle: { fontSize: 14, fontWeight: '900', color: C.warnText, marginBottom: 4 },
  ruleText: { fontSize: 13, lineHeight: 20, color: '#7C2D12' },
  err: { color: C.warn, fontSize: 14, fontWeight: '700', paddingHorizontal: PAGE },
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 10, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  field: { flex: 1, height: 46, borderRadius: 23, backgroundColor: C.soft2, paddingHorizontal: 16, justifyContent: 'center' },
  input: { fontSize: 15, color: C.text },
  send: { width: 46, height: 46, borderRadius: 23, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
});
