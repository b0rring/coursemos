import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { checkSafety } from '../../lib/api';
import { sendMsg, useRooms, warnMsg } from '../../lib/chat';
import { C, PAGE } from '../../lib/theme';

export default function ChatRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const room = useRooms().find((r) => r.id === id);
  const [text, setText] = useState('');
  const list = useRef<FlatList>(null);
  if (!room) return <Text style={{ padding: PAGE }}>대화방을 찾을 수 없어요</Text>;

  const send = () => {
    const t = text.trim();
    if (!t) return;
    setText('');
    const mid = sendMsg(room.id, t);
    // 보낸 뒤 AI가 위험한 내용인지 살피고, 위험하면 그 메시지 아래에 안내를 붙인다
    checkSafety(t).then((w) => w && warnMsg(room.id, mid, w));
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: room.with, headerBackTitle: '뒤로' }} />
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        {!!room.tourTitle && (
          <View style={s.tour}>
            <Ionicons name="map-outline" size={16} color={C.main} />
            <Text style={s.tourText} numberOfLines={1}>{room.tourTitle}</Text>
          </View>
        )}
        <FlatList
          ref={list}
          data={room.msgs}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: PAGE, gap: 10 }}
          onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={s.hint}>궁금한 점을 물어보세요. 결제와 개인정보는 대화로 주고받지 마세요.</Text>}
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
  hint: { textAlign: 'center', color: C.sub, fontSize: 15, lineHeight: 22, marginTop: 40 },
  bubble: { maxWidth: '80%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  mine: { backgroundColor: C.main },
  theirs: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  text: { fontSize: 16, lineHeight: 22, color: C.text },
  warn: { maxWidth: '85%', flexDirection: 'row', gap: 6, backgroundColor: '#FFF1E8', borderRadius: 12, padding: 10 },
  warnText: { flex: 1, fontSize: 14, lineHeight: 20, color: C.warn, fontWeight: '700' },
  bar: { flexDirection: 'row', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.card },
  input: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1, borderColor: C.line, paddingHorizontal: 16, fontSize: 16 },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
});
