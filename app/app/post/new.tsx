import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Header from '../../components/Header';
import { useAuth } from '../../lib/auth';
import { isVideo, photoUrl } from '../../lib/net';
import { addPost, updatePost, usePosts } from '../../lib/posts';
import { C, PAGE } from '../../lib/theme';

const MAX = 10;
const TAGS = ['빵지순례', '맛집', '골목', '카페', '사진 명소', '야경', '혼자 여행', '여행 상담'];

export default function NewPost() {
  const router = useRouter();
  const { user } = useAuth();
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const old = usePosts().find((x) => x.id === edit); // 고치는 중이면 원래 글
  const [tags, setTags] = useState<string[]>(old ? (old.tags.length ? old.tags : [old.kind]) : []);
  const [custom, setCustom] = useState('');
  const [title, setTitle] = useState(old?.title ?? '');
  const [body, setBody] = useState(old?.body ?? '');
  const [region, setRegion] = useState(old?.region ?? '');
  const [photos, setPhotos] = useState<string[]>(old?.photos ?? []);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images', 'videos'], quality: 0.7, allowsMultipleSelection: true, selectionLimit: MAX - photos.length, videoMaxDuration: 60 });
    if (!r.canceled) setPhotos([...photos, ...r.assets.map((a) => a.uri)].slice(0, MAX));
  };
  const toggle = (t: string) => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : tags.length < 5 ? [...tags, t] : tags);
  const addCustom = () => {
    const t = custom.trim().replace(/^#/, '').slice(0, 12);
    if (t && !tags.includes(t) && tags.length < 5) setTags([...tags, t]);
    setCustom('');
  };

  const submit = async () => {
    if (!user) return router.replace('/login');
    if (!photos.length) return setErr('사진이나 동영상을 하나 이상 골라 주세요');
    if (!title.trim() || !body.trim()) return setErr('제목과 내용을 적어 주세요');
    setBusy(true);
    try {
      const data = { title: title.trim(), kind: '여행 이야기' as const, body: body.trim(), photos, region: region.trim(), tags };
      const id = old ? (await updatePost(old.id, data), old.id) : await addPost(data);
      router.replace({ pathname: '/post/[id]', params: { id } });
    } catch (e) {
      setErr(e instanceof Error ? e.message : '올리지 못했어요');
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header
        title={old ? '포스트 수정' : '포스트 작성'}
        right={
          <Pressable style={[s.upload, busy && { opacity: 0.6 }]} disabled={busy} onPress={submit} accessibilityRole="button">
            <Text style={s.uploadText}>{busy ? '저장 중' : old ? '저장' : '올리기'}</Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={{ padding: PAGE, paddingBottom: 48, gap: 18 }} keyboardShouldPersistTaps="handled">
        <View style={s.photos}>
          {photos.length < MAX && (
            <Pressable style={s.add} onPress={pick} accessibilityRole="button" accessibilityLabel="사진 고르기">
              <Ionicons name="images-outline" size={24} color={C.main} />
              <Text style={s.addText}>{photos.length} / {MAX}</Text>
            </Pressable>
          )}
          {photos.map((u, i) => (
            <View key={u + i}>
              {isVideo(u) ? <View style={[s.thumb, s.vid]}><Ionicons name="videocam" size={28} color={C.sub} /></View> : <Image source={{ uri: photoUrl(u) }} style={s.thumb} />}
              {i === 0 && <Text style={s.first}>대표</Text>}
              <Pressable style={s.del} onPress={() => setPhotos(photos.filter((_, n) => n !== i))} accessibilityRole="button" accessibilityLabel="사진 빼기">
                <Ionicons name="close" size={14} color="#fff" />
              </Pressable>
            </View>
          ))}
        </View>
        <View style={s.field}>
          <Text style={s.label}>제목</Text>
          <TextInput style={[s.input, { height: 52, fontSize: 17, fontWeight: '700' }]} placeholder="제목" placeholderTextColor={C.sub} value={title} onChangeText={setTitle} />
        </View>
        <View style={s.field}>
          <Text style={s.label}>내용</Text>
          <TextInput style={[s.input, { minHeight: 170, paddingTop: 14, lineHeight: 24, textAlignVertical: 'top' }]} placeholder="여행 이야기, 팁, 상담 글을 자유롭게 적어 주세요" placeholderTextColor={C.sub} multiline value={body} onChangeText={setBody} />
        </View>
        <View style={s.field}>
          <Text style={s.label}>지역</Text>
          <View style={[s.input, { height: 50, flexDirection: 'row', alignItems: 'center', gap: 8 }]}>
            <Ionicons name="location-outline" size={18} color={C.main} />
            <TextInput style={{ flex: 1, fontSize: 15, color: C.text }} placeholder="예: 대전 중구" placeholderTextColor={C.sub} value={region} onChangeText={setRegion} />
          </View>
        </View>
        <View style={{ gap: 8 }}>
          <View style={s.tagHead}><Text style={s.label}>태그</Text><Text style={s.tagCount}>{tags.length} / 5</Text></View>
          <View style={s.tagRow}>
            {[...TAGS, ...tags.filter((t) => !TAGS.includes(t))].map((t) => {
              const on = tags.includes(t);
              return (
                <Pressable key={t} style={[s.tag, on && s.tagOn]} onPress={() => toggle(t)} accessibilityRole="button" accessibilityState={{ selected: on }}>
                  <Text style={[s.tagText, on && { color: C.mainDeep }]}>#{t}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={s.custom}>
            <Ionicons name="add" size={16} color={C.main} />
            <TextInput style={s.customInput} placeholder="태그 직접 추가" placeholderTextColor={C.sub} value={custom} onChangeText={setCustom} onSubmitEditing={addCustom} returnKeyType="done" />
          </View>
        </View>
        <Text style={s.note}>포스트가 공감을 받으면 인기도가 올라 꽃잎이 피어요.</Text>
        {!!err && <Text style={s.err}>{err}</Text>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  upload: { height: 40, marginRight: 6, paddingHorizontal: 16, borderRadius: 12, backgroundColor: C.main, justifyContent: 'center' },
  uploadText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  add: { width: 84, height: 84, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9BCE6', backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center', gap: 2 },
  addText: { fontSize: 12, fontWeight: '800', color: C.main },
  thumb: { width: 84, height: 84, borderRadius: 14 },
  vid: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  first: { position: 'absolute', left: 6, bottom: 6, fontSize: 11, fontWeight: '800', color: '#fff', backgroundColor: C.ink, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden' },
  del: { position: 'absolute', right: -6, top: -6, width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: '#fff', backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
  field: { gap: 6 },
  label: { fontSize: 14, fontWeight: '800', color: C.text },
  input: { borderWidth: 1, borderColor: C.field, borderRadius: 12, backgroundColor: '#fff', paddingHorizontal: 14, fontSize: 15, color: C.text },
  tagHead: { flexDirection: 'row', justifyContent: 'space-between' },
  tagCount: { fontSize: 14, fontWeight: '700', color: C.sub },
  tagRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tag: { height: 38, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  tagOn: { backgroundColor: C.mainSoft, borderColor: C.main, borderWidth: 1.5 },
  tagText: { fontSize: 14, fontWeight: '700', color: C.body },
  custom: { alignSelf: 'flex-start', height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9BCE6', borderRadius: 22, paddingHorizontal: 14 },
  customInput: { width: 120, fontSize: 14, color: C.text },
  note: { fontSize: 13, lineHeight: 19, color: C.sub },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
});
