import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { saveProfile } from '../lib/auth';
import { LEVELS, levelOf, toNext } from '../lib/badge';
import { useReviews } from '../lib/data';
import { go } from '../lib/nav';
import { Person } from '../lib/people';
import { C, PAGE } from '../lib/theme';
import Avatar from './Avatar';
import CosmosBadge, { Cosmos } from './CosmosBadge';

export const useRated = (p: Person) => {
  const reviews = useReviews().filter((r) => p.tours.some((t) => t.id === r.tourId));
  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : '';
  return { reviews, avg };
};

const Stat = ({ num, label }: { num: string; label: string }) => (
  <View style={{ flex: 1, alignItems: 'center' }}>
    <Text style={s.statNum}>{num}</Text>
    <Text style={s.statLabel}>{label}</Text>
  </View>
);

// 프로필 윗부분. 내 프로필(me)은 사진 바꾸기, 자기소개 고치기, 등급 진행이 더 보이고, 남이 보는 프로필은 가운데 정렬로 이름, 등급, 소개, 숫자만 보인다.
export default function ProfileHead({ p, me }: { p: Person; me?: boolean }) {
  const router = useRouter();
  const { avg } = useRated(p);
  const [bio, setBio] = useState(p.bio);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => setBio(p.bio), [p.bio]);

  const lv = levelOf(p.popularity);
  const next = toNext(p.popularity);
  const upper = [...LEVELS].reverse().find((l) => l.min > p.popularity);
  const ratio = upper ? (p.popularity - lv.min) / (upper.min - lv.min) : 1;
  const nextLv = upper ?? lv;

  const save = async (nextBio: string, avatar: string) => {
    setBusy(true);
    setErr('');
    try {
      await saveProfile(nextBio, avatar);
      return true;
    } catch (e) {
      setErr(e instanceof Error ? e.message : '저장하지 못했어요');
      return false;
    } finally {
      setBusy(false);
    }
  };
  const pickAvatar = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (!r.canceled) save(bio.trim(), r.assets[0].uri);
  };
  const toggleBio = async () => {
    if (editing && bio.trim() !== p.bio) await save(bio.trim(), p.avatar);
    setEditing(!editing);
  };
  const intro = p.bio ? p.bio.split('\n')[0] : '';

  if (!me)
    return (
      <View style={s.other}>
        <Avatar uri={p.avatar} name={p.name} size={84} />
        <View style={s.nameRow}><Text style={s.otherName}>{p.name}</Text><CosmosBadge popularity={p.popularity} size={26} /></View>
        {!!intro && <View style={s.sub}><Ionicons name="sparkles-outline" size={15} color={C.main} /><Text style={s.subText}>{intro}</Text></View>}
        {p.bio.includes('\n') && <Text style={s.bio}>{p.bio.split('\n').slice(1).join('\n')}</Text>}
        <View style={s.stats3}>
          <Stat num={p.popularity.toLocaleString('ko-KR')} label="인기도" />
          <Stat num={String(p.done)} label="진행 완료" />
          <Stat num={avg || '-'} label="후기 평균" />
        </View>
      </View>
    );

  return (
    <View style={s.card}>
      <View style={s.top}>
        <Pressable onPress={pickAvatar} disabled={busy} accessibilityRole="button" accessibilityLabel="프로필 사진 바꾸기">
          <Avatar uri={p.avatar} name={p.name} size={60} />
          <View style={s.cam}><Ionicons name="camera" size={12} color="#fff" /></View>
        </Pressable>
        <View style={{ flex: 1 }}>
          <View style={s.nameRow}><Text style={s.name}>{p.name}</Text><CosmosBadge popularity={p.popularity} size={24} /></View>
          {!!intro && <View style={[s.sub, { justifyContent: 'flex-start' }]}><Ionicons name="sparkles-outline" size={14} color={C.main} /><Text style={s.subText} numberOfLines={1}>{intro}</Text></View>}
        </View>
      </View>

      <View style={s.bioBox}>
        <View style={s.bioHead}>
          <Text style={s.bioTitle}>자기소개</Text>
          <Pressable style={[s.bioBtn, busy && { opacity: 0.5 }]} disabled={busy} onPress={toggleBio} accessibilityRole="button"><Text style={s.bioBtnText}>{editing ? '저장' : '수정'}</Text></Pressable>
        </View>
        {editing ? (
          <>
            <TextInput style={s.bioInput} value={bio} onChangeText={setBio} placeholder="자기소개를 적어 보세요" placeholderTextColor={C.sub} multiline maxLength={200} />
            <Text style={s.limit}>200자까지</Text>
          </>
        ) : (
          <Text style={s.bio}>{p.bio || '아직 자기소개가 없어요. 수정을 눌러 적어 보세요'}</Text>
        )}
        {!!err && <Text style={s.err}>{err}</Text>}
      </View>

      <Pressable style={s.grade} onPress={() => go(router, '/ranking')} accessibilityRole="button">
        <View style={s.gradeTop}>
          <View style={s.flowers}>
            <Cosmos petals={lv.petals} color={lv.color} size={22} />
            {!!upper && <><Ionicons name="chevron-forward" size={14} color={C.sub} /><Cosmos petals={nextLv.petals} color={nextLv.color} size={22} /></>}
          </View>
          <Text style={s.gradeLink}>등급 안내</Text>
        </View>
        <View style={s.bar}><View style={[s.fill, { width: `${Math.round(ratio * 100)}%`, backgroundColor: lv.color }]} /></View>
        <Text style={s.gradeText}>{next === null ? '꽃잎이 모두 피었어요' : <>다음 꽃잎까지 <Text style={{ fontWeight: '900' }}>{next}점</Text> 남았어요</>}</Text>
      </Pressable>

      <View style={s.stats3}>
        <Stat num={p.popularity.toLocaleString('ko-KR')} label="인기도" />
        <Stat num={String(p.done)} label="진행 완료" />
        <Stat num={avg || '-'} label="후기 평균" />
      </View>
    </View>
  );
}

// 제목 한 줄, 오른쪽에 짧은 글이나 "전체보기"
export function Section({ title, extra, right }: { title: string; extra?: string; right?: React.ReactNode }) {
  return (
    <View style={s.sec}>
      <View style={s.secLeft}>
        <Text style={s.h2}>{title}</Text>
        {!!extra && <Text style={s.extra}>{extra}</Text>}
      </View>
      {right}
    </View>
  );
}

// 받은 후기 목록
export function Reviews({ p }: { p: Person }) {
  const { reviews, avg } = useRated(p);
  return (
    <>
      <Section title={`받은 후기 ${reviews.length}`} extra={avg ? `평균 ${avg}점` : undefined} />
      <View style={s.list}>
        {reviews.length === 0 && <Text style={s.empty}>아직 받은 후기가 없어요</Text>}
        {reviews.map((r) => (
          <View key={r.id} style={s.review}>
            <View style={s.rtop}>
              <Avatar name={r.author} size={32} />
              <Text style={s.rname}>{r.author}</Text>
              <Text style={s.stars}>{'★'.repeat(r.rating)}</Text>
            </View>
            <Text style={s.rtour}>{p.tours.find((t) => t.id === r.tourId)?.title}</Text>
            <Text style={s.rtext}>{r.text}</Text>
          </View>
        ))}
      </View>
    </>
  );
}

const s = StyleSheet.create({
  card: { marginHorizontal: PAGE, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 22, padding: 18, gap: 14 },
  top: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  cam: { position: 'absolute', right: -2, bottom: -2, width: 22, height: 22, borderRadius: 11, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: { fontSize: 19, fontWeight: '900', color: C.text },
  sub: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, marginTop: 2 },
  subText: { fontSize: 13, color: C.sub, flexShrink: 1 },
  bioBox: { borderTopWidth: 1, borderTopColor: C.rule, paddingTop: 12, gap: 6 },
  bioHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bioTitle: { fontSize: 14, fontWeight: '900', color: C.text },
  bioBtn: { height: 36, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: C.field, justifyContent: 'center' },
  bioBtnText: { fontSize: 13, fontWeight: '800', color: C.text },
  bio: { fontSize: 14, lineHeight: 22, color: C.body },
  bioInput: { minHeight: 100, borderRadius: 12, borderWidth: 1.5, borderColor: C.chip, padding: 12, fontSize: 14, lineHeight: 22, color: C.text, textAlignVertical: 'top' },
  limit: { textAlign: 'right', fontSize: 12, color: C.sub },
  err: { color: C.warn, fontSize: 13, fontWeight: '700' },
  grade: { backgroundColor: C.bg, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, gap: 8 },
  gradeTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  flowers: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  gradeLink: { fontSize: 13, fontWeight: '800', color: C.main },
  bar: { height: 8, borderRadius: 4, backgroundColor: C.field, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  gradeText: { fontSize: 13, color: C.body },
  stats3: { flexDirection: 'row', alignSelf: 'stretch' },
  statNum: { fontSize: 18, fontWeight: '900', color: C.text },
  statLabel: { fontSize: 12, color: C.sub },
  other: { backgroundColor: '#fff', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 22, alignItems: 'center', gap: 10 },
  otherName: { fontSize: 22, fontWeight: '900', color: C.text },
  stats: { flexDirection: 'row' },
  sec: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginHorizontal: PAGE, marginTop: 26, marginBottom: 10 },
  secLeft: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  h2: { fontSize: 18, fontWeight: '900', color: C.text },
  extra: { fontSize: 14, fontWeight: '800', color: C.gold },
  list: { paddingHorizontal: PAGE, gap: 8 },
  empty: { fontSize: 14, color: C.sub, textAlign: 'center', paddingVertical: 18 },
  review: { backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14, gap: 6 },
  rtop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rname: { flex: 1, fontSize: 14, fontWeight: '800', color: C.text },
  stars: { color: C.star, fontSize: 14 },
  rtour: { fontSize: 12, fontWeight: '700', color: C.main },
  rtext: { fontSize: 14, lineHeight: 22, color: C.body },
});
