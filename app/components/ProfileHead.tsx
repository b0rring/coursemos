import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { saveProfile, useAuth } from '../lib/auth';
import { LEVELS, levelOf, toNext } from '../lib/badge';
import { useReviews } from '../lib/data';
import { Person } from '../lib/people';
import { C, PAGE } from '../lib/theme';
import Avatar from './Avatar';
import CosmosBadge from './CosmosBadge';

// 프로필 윗부분. 내 프로필(me)과 남이 보는 내 프로필이 같은 모양에서 갈린다.
// 나에게는 사진 바꾸기, 소개글 고치기, 이메일이 더 보이고, 남에게는 이름, 등급, 소개글, 숫자, 받은 후기만 보인다.
export default function ProfileHead({ p, me }: { p: Person; me?: boolean }) {
  const { user } = useAuth();
  const reviews = useReviews().filter((r) => p.tours.some((t) => t.id === r.tourId));
  const [bio, setBio] = useState(p.bio);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => setBio(p.bio), [p.bio]);

  const lv = levelOf(p.popularity);
  const next = toNext(p.popularity);
  const upper = [...LEVELS].reverse().find((l) => l.min > p.popularity)?.min ?? lv.min;
  const ratio = upper === lv.min ? 1 : (p.popularity - lv.min) / (upper - lv.min);
  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : '-';

  const save = async (nextBio: string, avatar: string) => {
    setBusy(true);
    setErr('');
    try {
      await saveProfile(nextBio, avatar);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '저장하지 못했어요');
    }
    setBusy(false);
  };
  const pickAvatar = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (!r.canceled) save(bio.trim(), r.assets[0].uri);
  };

  return (
    <View>
      <View style={s.card}>
        <Pressable onPress={me ? pickAvatar : undefined} disabled={!me || busy} accessibilityRole={me ? 'button' : undefined} accessibilityLabel="프로필 사진 바꾸기">
          <Avatar uri={p.avatar} size={88} />
          {me && <View style={s.cam}><Ionicons name="camera" size={16} color="#fff" /></View>}
        </Pressable>
        <Text style={s.name}>{p.name}</Text>
        <View style={s.row}>
          <CosmosBadge popularity={p.popularity} size={40} />
          <Text style={[s.chip, lv.verified ? s.chipOk : s.chipOff]}>{lv.verified ? '인증됨' : '인증 전, 5잎부터 인증'}</Text>
        </View>
        <Text style={s.meta}>인기도 {p.popularity}점</Text>
        <View style={s.bar}><View style={[s.barFill, { width: `${Math.round(ratio * 100)}%`, backgroundColor: lv.color }]} /></View>
        <Text style={s.meta}>{next === null ? '꽃잎이 8장 모두 피었어요' : `다음 잎까지 ${next}점`}</Text>

        {me ? (
          <View style={s.bioBox}>
            <TextInput style={s.bioInput} value={bio} onChangeText={setBio} placeholder="자기소개를 적어 보세요 (200자까지)" multiline maxLength={200} />
            {bio.trim() !== p.bio && (
              <Pressable style={[s.save, busy && { opacity: 0.6 }]} disabled={busy} onPress={() => save(bio.trim(), p.avatar)} accessibilityRole="button"><Text style={s.saveText}>소개글 저장</Text></Pressable>
            )}
          </View>
        ) : (
          !!p.bio && <Text style={s.bio}>{p.bio}</Text>
        )}
        {!!err && <Text style={s.err}>{err}</Text>}

        <View style={s.stats}>
          <View style={s.stat}><Text style={s.statNum}>{p.done}회</Text><Text style={s.statLabel}>진행한 투어</Text></View>
          <View style={s.stat}><Text style={s.statNum}>{p.posts.length}편</Text><Text style={s.statLabel}>작성 포스트</Text></View>
          <View style={s.stat}><Text style={s.statNum}>{reviews.length}개</Text><Text style={s.statLabel}>받은 후기, 평점 {avg}</Text></View>
        </View>
        {me && !!user && <Text style={s.private}>{user.email}, 이메일은 나에게만 보여요</Text>}
      </View>

      <Text style={s.h2}>받은 후기 {reviews.length}</Text>
      {reviews.length === 0 && <Text style={[s.meta, { paddingHorizontal: PAGE }]}>아직 받은 후기가 없어요</Text>}
      {reviews.map((r) => (
        <View key={r.id} style={s.review}>
          <Text style={s.rname}>{r.author} <Text style={{ color: '#F5A524' }}>{'★'.repeat(r.rating)}</Text></Text>
          <Text style={s.rtour}>{p.tours.find((t) => t.id === r.tourId)?.title}</Text>
          <Text style={s.rtext}>{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { alignItems: 'center', gap: 8, padding: PAGE, backgroundColor: C.card },
  cam: { position: 'absolute', right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.card },
  name: { fontSize: 24, fontWeight: '900', color: C.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chip: { fontSize: 13, fontWeight: '800', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, overflow: 'hidden' },
  chipOk: { color: C.biz, backgroundColor: C.bizSoft },
  chipOff: { color: C.sub, backgroundColor: C.bg },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.line, overflow: 'hidden', alignSelf: 'stretch' },
  barFill: { height: 8, borderRadius: 4 },
  bioBox: { alignSelf: 'stretch', gap: 8 },
  bioInput: { minHeight: 64, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.bg, padding: 12, fontSize: 15, textAlignVertical: 'top' },
  bio: { alignSelf: 'stretch', fontSize: 15, lineHeight: 22, color: C.text, textAlign: 'center' },
  save: { minHeight: 44, borderRadius: 12, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  saveText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  stats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 8 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statNum: { fontSize: 20, fontWeight: '900', color: C.text },
  statLabel: { fontSize: 12, color: C.sub, textAlign: 'center' },
  private: { fontSize: 13, color: C.sub },
  err: { color: C.warn, fontSize: 14, fontWeight: '700' },
  meta: { fontSize: 15, color: C.sub },
  h2: { fontSize: 18, fontWeight: '800', color: C.text, padding: PAGE, paddingBottom: 8 },
  review: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 12, gap: 2, marginHorizontal: PAGE, marginBottom: 8 },
  rname: { fontSize: 15, fontWeight: '800', color: C.text },
  rtour: { fontSize: 13, color: C.sub },
  rtext: { fontSize: 15, lineHeight: 22, color: C.text },
});
