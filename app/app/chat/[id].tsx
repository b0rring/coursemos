import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { sendMsg, useRooms } from '../../lib/chat';
import { reportTarget } from '../../lib/report';
import { C, PAGE } from '../../lib/theme';

export default function ChatRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const room = useRooms().find((r) => r.id === id);
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const list = useRef<FlatList>(null);
  if (!room) return <Text style={{ padding: PAGE }}>대화방을 찾을 수 없어요</Text>;

  const send = async () => {
    const t = text.trim();
    if (!t) return;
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
    <>
      <Stack.Screen
        options={{
          headerShown: true,
          title: room.withName,
          headerBackTitle: '뒤로',
          headerRight: () => (
            <Pressable onPress={() => reportTarget('chat', room.id)} hitSlop={10} accessibilityRole="button" accessibilityLabel="신고">
              <Ionicons name="flag-outline" size={22} color={C.sub} />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        {!!room.tourTitle && (
          <View style={s.tour}>
            <Ionicons name="map-outline" size={16} color={C.main} />
            <Text style={s.tourText} numberOfLines={1}>{room.tourTitle}</Text>
          </View>
        )}
        <View style={s.notice}>
          <Ionicons name="shield-outline" size={16} color={C.warn} />
          <Text style={s.noticeText}>결제와 연락은 코스모스 안에서만 해 주세요. 계좌 이체나 다른 메신저로 옮기자는 말은 사기일 수 있어요.</Text>
        </View>
        <FlatList
          ref={list}
          data={room.msgs}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: PAGE, gap: 10 }}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={s.hint}>궁금한 점을 물어보세요.</Text>}
          renderItem={({ item: m }) => (
            <View style={{ alignItems: m.mine ? 'flex-end' : 'flex-start', gap: 4 }}>
              <View style={[s.bubble, m.mine ? s.mine : s.theirs]}>
                <Text style={[s.text, m.mine && { color: '#fff' }]}>{m.text}</Text>
              </View>
              {!!m.warn && (
                <View style={s.warn}>
                  <Ionicons name="warning" size={16} color={C.warn} />
                  <Text style={s.warnText}>{m.warn}</Text>
                </View>
              )}
            </View>
          )}
        />
        {!!err && <Text style={s.err}>{err}</Text>}
        <View style={s.bar}>
          <TextInput style={s.input} placeholder="메시지 보내기" value={text} onChangeText={setText} onSubmitEditing={send} />
          <Pressable style={s.send} onPress={send} accessibilityRole="button" accessibilityLabel="보내기"><Ionicons name="send" size={22} color="#fff" /></Pressable>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const s = StyleSheet.create({
  tour: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: PAGE, paddingVertical: 10, backgroundColor: C.mainSoft },
  tourText: { flex: 1, fontSize: 14, fontWeight: '700', color: C.main },
  notice: { flexDirection: 'row', gap: 6, paddingHorizontal: PAGE, paddingVertical: 8, backgroundColor: '#FFF1E8' },
  noticeText: { flex: 1, fontSize: 12, lineHeight: 17, color: C.warn, fontWeight: '700' },
  hint: { textAlign: 'center', color: C.sub, fontSize: 15, lineHeight: 22, marginTop: 40 },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: C.main },
  theirs: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  text: { fontSize: 16, lineHeight: 22, color: C.text },
  warn: { maxWidth: '85%', flexDirection: 'row', gap: 6, backgroundColor: '#FFF1E8', borderRadius: 12, padding: 10 },
  warnText: { flex: 1, fontSize: 14, lineHeight: 20, color: C.warn, fontWeight: '700' },
  err: { color: C.warn, fontSize: 14, fontWeight: '700', paddingHorizontal: PAGE },
  bar: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  input: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, fontSize: 16 },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
});
