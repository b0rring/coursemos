import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Chip from '../../components/Chip';
import { useAuth } from '../../lib/auth';
import { isVideo } from '../../lib/net';
import { KINDS, Kind, addPost } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

const MAX = 10;

export default function NewPost() {
  const router = useRouter();
  const { user } = useAuth();
  const [kind, setKind] = useState<Kind>('여행 이야기');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: MAX - photos.length, videoMaxDuration: 60 });
    if (!r.canceled) setPhotos([...photos, ...r.assets.map((a) => a.uri)].slice(0, MAX));
  };

  const submit = async () => {
    if (!user) return router.replace('/login');
    if (!photos.length) return setErr('사진이나 동영상을 하나 이상 골라 주세요');
    if (!title.trim() || !body.trim()) return setErr('제목과 내용을 적어 주세요');
    setBusy(true);
    try {
      const id = await addPost({ title: title.trim(), kind, body: body.trim(), photos });
      router.replace({ pathname: '/post/[id]', params: { id } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '올리지 못했어요');
    }
    setBusy(false);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '포스트 작성', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={s.photos}>
          {photos.map((u, i) => (
            <View key={u + i} style={s.thumbWrap}>
              {isVideo(u) ? <View style={[s.thumb, s.add]}><Ionicons name="videocam" size={30} color={C.sub} /></View> : <Image source={{ uri: u }} style={s.thumb} />}
              {i === 0 && <Text style={s.first}>대표</Text>}
              <Pressable style={s.del} onPress={() => setPhotos(photos.filter((_, n) => n !== i))} hitSlop={6} accessibilityRole="button" accessibilityLabel="사진 빼기">
                <Ionicons name="close" size={16} color="#fff" />
              </Pressable>
            </View>
          ))}
          {photos.length < MAX && (
            <Pressable style={[s.thumb, s.add]} onPress={pick} accessibilityRole="button" accessibilityLabel="사진 고르기">
              <Ionicons name="images-outline" size={28} color={C.sub} />
              <Text style={s.hint}>{photos.length}/{MAX}</Text>
            </Pressable>
          )}
        </View>
        <View style={s.chips}>{KINDS.map((k) => <Chip key={k} label={k} on={kind === k} onPress={() => setKind(k)} />)}</View>
        <TextInput style={[s.input, { fontSize: 20, fontWeight: '800' }]} placeholder="제목" value={title} onChangeText={setTitle} />
        <TextInput style={[s.input, { minHeight: 140, textAlignVertical: 'top' }]} placeholder="여행 이야기, 팁, 상담 글을 자유롭게 적어 주세요" multiline value={body} onChangeText={setBody} />
        {!!err && <Text style={s.err}>{err}</Text>}
        <Pressable style={[s.go, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit} accessibilityRole="button"><Text style={s.goText}>{busy ? '올리고 있어요' : '올리기'}</Text></Pressable>
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  thumbWrap: { position: 'relative' },
  thumb: { width: 100, height: 125, borderRadius: 12 },
  add: { borderWidth: 1, borderColor: C.line, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', gap: 2 },
  first: { position: 'absolute', left: 6, bottom: 6, fontSize: 12, fontWeight: '800', color: '#fff', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, overflow: 'hidden' },
  del: { position: 'absolute', top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center' },
  hint: { fontSize: 14, color: C.sub },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  input: { minHeight: 52, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14, paddingVertical: 12, fontSize: 17 },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  go: { minHeight: 56, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
