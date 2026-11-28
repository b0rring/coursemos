import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Header from '../components/Header';
import SidoTiles from '../components/SidoTiles';
import { useAuth } from '../lib/auth';
import { go } from '../lib/nav';
import { photoUrl } from '../lib/net';
import { usePeople } from '../lib/people';
import { usePosts } from '../lib/posts';
import { addRecord, cellKey, delRecord, postsByCell, useRecords } from '../lib/records';
import { sidoOf } from '../lib/regions';
import { C, PAGE } from '../lib/theme';

const COLS = 5;

// 지역 지도: 위에서 시도를 고르면 아래에 시군구 칸이 하얀 지도로 나온다.
// 전체 모드는 그 칸에 올라온 포스트와 기록 사진을, 내 기록 모드는 내가 찍은 사진을 칸 크기에 맞춰 채운다.
export default function RegionMap() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ sido?: string; user?: string }>();
  const owner = params.user; // 정해지면 그 사람의 여행 기록만 보여 준다
  const people = usePeople();
  const posts = usePosts();
  const records = useRecords();
  const [mine, setMine] = useState(!!owner || false);
  const [sido, setSido] = useState(params.sido && sidoOf(params.sido) ? params.sido : '서울');
  const [cell, setCell] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const who = owner ?? (mine ? user?.id : undefined);
  const byCell = postsByCell(posts);
  const shown = records.filter((r) => !who || r.userId === who);
  const counts: Record<string, number> = {};
  byCell.forEach((v, k) => { if (!who) counts[k.split('|')[0]] = (counts[k.split('|')[0]] ?? 0) + v.length; });
  shown.forEach((r) => { counts[r.sido] = (counts[r.sido] ?? 0) + 1; });

  const sd = sidoOf(sido)!;
  const recOf = (g: string) => shown.find((r) => r.sido === sido && r.sigungu === g); // 가장 최근 것
  const cellPosts = cell ? byCell.get(cellKey(sido, cell)) ?? [] : [];
  const mineRec = cell ? records.find((r) => r.userId === user?.id && r.sido === sido && r.sigungu === cell) : undefined;
  const ownerName = owner ? people.find((p) => p.key === owner)?.name : '';

  const pick = async () => {
    if (!user) return go(router, '/login');
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    if (r.canceled) return;
    setBusy(true);
    setErr('');
    try {
      await addRecord(sido, cell, r.assets[0].uri);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '기록하지 못했어요');
    }
    setBusy(false);
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title={owner ? `${ownerName || ''} 여행 기록`.trim() : '지역 지도'} />
      <ScrollView contentContainerStyle={{ padding: PAGE, paddingBottom: 48, gap: 16 }}>
        {!owner && (
          <View style={s.modes}>
            {[['전체', false], ['내 기록', true]].map(([n, v]) => (
              <Pressable key={String(n)} style={[s.mode, mine === v && s.modeOn]} onPress={() => (v && !user ? go(router, '/login') : (setMine(v as boolean), setCell('')))} accessibilityRole="button">
                <Text style={[s.modeText, mine === v && { color: '#fff' }]}>{String(n)}</Text>
              </Pressable>
            ))}
          </View>
        )}
        <Text style={s.help}>
          {who ? '시군구 칸을 누르고 그 지역에서 찍은 사진을 올리면 칸 크기에 맞게 채워져요' : '포스트에 적힌 지역과 여행 기록이 지도에 표시돼요. 칸의 숫자는 개수예요'}
        </Text>
        <SidoTiles counts={counts} selected={sido} onPick={(x) => (setSido(x), setCell(''))} />

        <View style={s.map}>
          <View style={s.mapHead}>
            <Text style={s.mapTitle}>{sd.name}</Text>
            <Text style={s.mapSub}>{shown.filter((r) => r.sido === sido).length}/{sd.list.length}칸 기록</Text>
          </View>
          <View style={s.grid}>
            {sd.list.map((g) => {
              const rec = recOf(g);
              const n = byCell.get(cellKey(sido, g))?.length ?? 0;
              const on = cell === g;
              return (
                <Pressable key={g} style={[s.cell, on && s.cellOn]} onPress={() => setCell(on ? '' : g)} accessibilityRole="button" accessibilityLabel={`${g}${rec ? ', 기록 있음' : ''}`}>
                  {!!rec && <Image source={{ uri: photoUrl(rec.photo) }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
                  {!!rec && <View style={s.shade} />}
                  <Text style={[s.cellName, !!rec && { color: '#fff' }]} numberOfLines={2}>{g.replace(/(시|군|구)$/, '')}</Text>
                  {!who && n > 0 && <View style={s.dot}><Text style={s.dotText}>{n}</Text></View>}
                </Pressable>
              );
            })}
          </View>
        </View>

        {!!cell && (
          <View style={s.detail}>
            <Text style={s.dTitle}>{sido} {cell}</Text>
            {!who && !!cellPosts.length && (
              <View style={{ gap: 8 }}>
                <Text style={s.dSub}>여기서 쓴 포스트 {cellPosts.length}개</Text>
                {cellPosts.map((p) => (
                  <Pressable key={p.id} style={s.post} onPress={() => go(router, { pathname: '/post/[id]', params: { id: p.id } })} accessibilityRole="button">
                    <Text style={s.postTitle} numberOfLines={1}>{p.title}</Text>
                    <Text style={s.postSub}>{p.author}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {!who && !cellPosts.length && <Text style={s.dSub}>아직 이 지역 포스트가 없어요</Text>}
            {!!user && who === user.id && (
              <>
                {!!err && <Text style={s.err}>{err}</Text>}
                <Pressable style={[s.add, busy && { opacity: 0.6 }]} disabled={busy} onPress={pick} accessibilityRole="button">
                  <Ionicons name="camera-outline" size={18} color="#fff" />
                  <Text style={s.addText}>{busy ? '올리는 중' : mineRec ? '내 사진 바꾸기' : '이 지역에서 찍은 사진 올리기'}</Text>
                </Pressable>
                {!!mineRec && <Pressable style={s.del} onPress={() => delRecord(mineRec.id).catch(() => {})} accessibilityRole="button"><Text style={s.delText}>내 기록 지우기</Text></Pressable>}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  modes: { flexDirection: 'row', gap: 6 },
  mode: { height: 40, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  modeOn: { backgroundColor: C.ink, borderColor: C.ink },
  modeText: { fontSize: 14, fontWeight: '800', color: C.body },
  help: { fontSize: 13, lineHeight: 19, color: C.sub },
  map: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 12, gap: 10 },
  mapHead: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  mapTitle: { fontSize: 18, fontWeight: '900', color: C.text },
  mapSub: { fontSize: 13, fontWeight: '700', color: C.sub },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  cell: { width: `${(100 - (COLS - 1) * 1.4) / COLS}%`, aspectRatio: 1, borderRadius: 10, borderWidth: 1, borderColor: C.line, backgroundColor: '#fff', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', padding: 2 },
  cellOn: { borderColor: C.main, borderWidth: 2 },
  shade: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(24,20,31,0.28)' },
  cellName: { fontSize: 11, fontWeight: '800', color: C.body, textAlign: 'center' },
  dot: { position: 'absolute', top: 3, right: 3, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  dotText: { color: '#fff', fontSize: 10, fontWeight: '900' },
  detail: { backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 16, gap: 10 },
  dTitle: { fontSize: 17, fontWeight: '900', color: C.text },
  dSub: { fontSize: 13, fontWeight: '700', color: C.sub },
  post: { backgroundColor: C.bg, borderRadius: 12, padding: 12 },
  postTitle: { fontSize: 14, fontWeight: '800', color: C.text },
  postSub: { fontSize: 12, color: C.sub, marginTop: 2 },
  err: { color: C.warn, fontSize: 13, fontWeight: '700' },
  add: { height: 50, borderRadius: 14, backgroundColor: C.main, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  addText: { color: '#fff', fontSize: 15, fontWeight: '800' },
  del: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  delText: { fontSize: 14, fontWeight: '800', color: C.warn },
});
