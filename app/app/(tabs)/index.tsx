import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Avatar from '../../components/Avatar';
import CosmosBadge from '../../components/CosmosBadge';
import PostCard from '../../components/PostCard';
import TabHeader, { Bell, IconButton } from '../../components/TabHeader';
import { useReviews, useTours, won } from '../../lib/data';
import { postScore, tourScore } from '../../lib/hot';
import { go } from '../../lib/nav';
import { photoUrl } from '../../lib/net';
import { useOnline } from '../../lib/notify';
import { usePeople } from '../../lib/people';
import { usePosts } from '../../lib/posts';
import { refreshAll } from '../../lib/sync';
import { C, PAGE } from '../../lib/theme';

// 섹션 제목: 왼쪽에 제목과 설명, 오른쪽에 "전체 보기"
function Head({ title, sub, onMore }: { title: string; sub?: string; onMore?: () => void }) {
  return (
    <View style={s.sec}>
      <View style={{ flex: 1 }}>
        <Text style={s.h2}>{title}</Text>
        {!!sub && <Text style={s.secSub}>{sub}</Text>}
      </View>
      {!!onMore && (
        <Pressable style={s.more} onPress={onMore} accessibilityRole="button"><Text style={s.moreText}>전체 보기</Text></Pressable>
      )}
    </View>
  );
}

// 홈: 로고와 검색, 알림 / AI 추천 카드 / 지역 칩 / 추천 로컬 투어 / 이번 달 랭킹 / 현지인의 포스트
export default function Home() {
  const router = useRouter();
  const online = useOnline();
  const tours = useTours();
  const people = usePeople();
  const [q, setQ] = useState('');
  const [region, setRegion] = useState('전체');
  const [refreshing, setRefreshing] = useState(false);

  const regions = ['전체', ...[...new Set(tours.map((t) => t.region))].slice(0, 8)];
  const reviews = useReviews();
  const popular = [...tours].sort((a, b) => tourScore(b, reviews) - tourScore(a, reviews)).filter((t) => region === '전체' || t.region === region);
  const hot = popular.slice(0, 6);
  const top3 = people.filter((p) => p.tours.length > 0).slice(0, 3);
  const posts = [...usePosts()].sort((a, b) => postScore(b) - postScore(a)).slice(0, 1);
  const search = () => go(router, { pathname: '/match', params: { q: q.trim() } });

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <TabHeader brand>
        <IconButton name="search" label="검색" onPress={() => router.navigate('/tours')} />
        <Bell />
      </TabHeader>
      {!online && <Text style={s.offline}>서버에 연결하지 못했어요. 아래로 당겨서 다시 불러오세요</Text>}
      <ScrollView
        contentContainerStyle={{ paddingBottom: 30 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => (setRefreshing(true), await refreshAll(), setRefreshing(false))} />}
      >
        <View style={s.hero}>
          <Text style={s.heroTag}>현지인이 안내하는 로컬 여행</Text>
          <Text style={s.heroTitle}>현지인의 시선으로,{'\n'}<Text style={{ color: C.main }}>나만의 로컬 여행</Text></Text>
          <View style={s.ask}>
            <Ionicons name="sparkles-outline" size={20} color={C.main} />
            <TextInput style={s.askInput} placeholder="예: 대전에서 두 시간 먹거리 여행" placeholderTextColor={C.sub} value={q} onChangeText={setQ} onSubmitEditing={search} returnKeyType="search" />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable style={s.heroBtn} onPress={() => go(router, '/match')} accessibilityRole="button"><Text style={s.heroBtnText}>AI로 투어 추천받기</Text></Pressable>
            <Pressable style={s.dateBtn} onPress={() => go(router, '/dates')} accessibilityRole="button">
              <Ionicons name="calendar-outline" size={18} color={C.main} />
              <Text style={s.dateBtnText}>날짜로</Text>
            </Pressable>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.chips}>
          {regions.map((r) => (
            <Pressable key={r} style={[s.chip, region === r && s.chipOn]} onPress={() => setRegion(r)} accessibilityRole="button" accessibilityState={{ selected: region === r }}>
              <Text style={[s.chipText, region === r && { color: '#fff' }]}>{r}</Text>
            </Pressable>
          ))}
        </ScrollView>

        <Head title="추천 로컬 투어" sub="인기도가 높은 현지인 코스예요" onMore={() => router.navigate('/tours')} />
        {hot.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingHorizontal: PAGE }}>
            {hot.map((t) => (
              <Pressable key={t.id} style={s.tour} onPress={() => go(router, { pathname: '/tour/[id]', params: { id: t.id } })} accessibilityRole="button">
                <View style={[s.tourPhoto, { backgroundColor: `hsl(${t.hue},45%,86%)` }]}>
                  {!!t.photos[0] && <Image source={{ uri: photoUrl(t.photos[0]) }} style={{ flex: 1 }} />}
                  <Text style={s.tourTag}>{t.days}</Text>
                  {t.business && <Text style={s.tourBiz}>사업자</Text>}
                </View>
                <View style={s.tourBody}>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <Text style={s.tourMeta}>{t.region}</Text>
                    <Text style={s.tourMeta}>최대 {t.capacity}명</Text>
                  </View>
                  <Text style={s.tourTitle} numberOfLines={2}>{t.title}</Text>
                  <View style={s.tourRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 1 }}>
                      <CosmosBadge popularity={people.find((p) => p.key === t.hostId)?.popularity ?? 0} size={18} />
                      <Text style={s.host} numberOfLines={1}>{t.host}</Text>
                    </View>
                    <Text style={s.tourPrice}>{won(t.price)}</Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          <Text style={[s.empty, { paddingHorizontal: PAGE }]}>{tours.length ? '이 지역에는 아직 투어가 없어요' : '아직 등록된 투어가 없어요. 가운데 + 버튼으로 첫 투어를 올려 보세요'}</Text>
        )}

        {(
          <View style={s.rank}>
            <View style={s.rankHead}>
              <Text style={s.rankTitle}>이번 달 랭킹</Text>
              <Pressable style={s.more} onPress={() => go(router, '/ranking')} accessibilityRole="button"><Text style={s.moreText}>전체 보기</Text></Pressable>
            </View>
            {!top3.length && <Text style={[s.empty, { paddingVertical: 18, textAlign: 'center' }]}>투어를 연 진행자가 생기면 랭킹이 나와요</Text>}
            {top3.map((p) => (
              <Pressable key={p.key} style={s.rankRow} onPress={() => go(router, { pathname: '/user/[key]', params: { key: p.key } })} accessibilityRole="button">
                <Text style={s.rankNo}>{people.filter((x) => x.tours.length > 0).indexOf(p) + 1}</Text>
                <Avatar uri={p.avatar} name={p.name} size={40} />
                <View style={{ flex: 1 }}>
                  <Text style={s.rankName} numberOfLines={1}>{p.name}</Text>
                  <Text style={s.rankSub} numberOfLines={1}>{[p.tours[0]?.region, `투어 ${p.tours.length}개`].filter(Boolean).join(', ')}</Text>
                </View>
                <CosmosBadge popularity={p.popularity} size={24} />
              </Pressable>
            ))}
          </View>
        )}

        <Head title="현지인의 포스트" onMore={() => go(router, '/posts')} />
        {posts.length ? posts.map((p) => <PostCard key={p.id} p={p} />) : <Text style={[s.empty, { paddingHorizontal: PAGE }]}>아직 포스트가 없어요</Text>}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  offline: { marginHorizontal: PAGE, marginBottom: 8, padding: 10, borderRadius: 10, backgroundColor: C.warnSoft, color: C.warn, fontSize: 13, fontWeight: '700' },
  hero: { marginHorizontal: PAGE, marginTop: 4, padding: 20, paddingTop: 22, borderRadius: 24, backgroundColor: C.mainSoft, gap: 14 },
  heroTag: { alignSelf: 'flex-start', fontSize: 13, fontWeight: '700', color: C.mainDeep, backgroundColor: '#fff', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, overflow: 'hidden' },
  heroTitle: { fontSize: 27, lineHeight: 35, fontWeight: '900', letterSpacing: -0.6, color: C.text },
  ask: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 16, borderWidth: 1.5, borderColor: C.chip, paddingHorizontal: 14 },
  askInput: { flex: 1, minHeight: 48, fontSize: 15, color: C.text },
  heroBtn: { flex: 1, height: 50, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  heroBtnText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  dateBtn: { width: 110, height: 50, borderRadius: 14, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dateBtnText: { fontSize: 15, fontWeight: '700', color: C.text },
  chips: { gap: 8, paddingHorizontal: PAGE, paddingTop: 18 },
  chip: { height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: C.field, backgroundColor: '#fff', justifyContent: 'center' },
  chipOn: { backgroundColor: C.ink, borderColor: C.ink },
  chipText: { fontSize: 14, fontWeight: '800', color: C.body },
  sec: { flexDirection: 'row', alignItems: 'flex-end', paddingHorizontal: PAGE, marginTop: 28, marginBottom: 12 },
  h2: { fontSize: 21, fontWeight: '900', letterSpacing: -0.4, color: C.text },
  secSub: { fontSize: 14, color: C.sub, marginTop: 4 },
  more: { minHeight: 44, justifyContent: 'center' },
  moreText: { fontSize: 14, fontWeight: '800', color: C.main },
  tour: { width: 250, backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: C.line, overflow: 'hidden' },
  tourPhoto: { height: 150 },
  tourTag: { position: 'absolute', left: 10, top: 10, fontSize: 12, fontWeight: '800', color: C.text, backgroundColor: 'rgba(255,255,255,0.92)', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, overflow: 'hidden' },
  tourBiz: { position: 'absolute', right: 10, top: 10, fontSize: 12, fontWeight: '800', color: '#fff', backgroundColor: C.biz, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 999, overflow: 'hidden' },
  tourBody: { padding: 14, paddingBottom: 16, gap: 6 },
  tourMeta: { fontSize: 13, color: C.sub },
  tourTitle: { fontSize: 17, fontWeight: '800', lineHeight: 23, color: C.text, minHeight: 46 },
  tourRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, gap: 8 },
  host: { fontSize: 14, fontWeight: '700', color: C.text, flexShrink: 1 },
  tourPrice: { fontSize: 17, fontWeight: '900', color: C.text },
  rank: { marginHorizontal: PAGE, marginTop: 28, backgroundColor: '#fff', borderRadius: 20, borderWidth: 1, borderColor: C.line, paddingHorizontal: 18, paddingTop: 6, paddingBottom: 8 },
  rankHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rankTitle: { fontSize: 19, fontWeight: '900', color: C.text },
  rankRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.rule },
  rankNo: { width: 18, fontSize: 16, fontWeight: '900', color: C.main },
  rankName: { fontSize: 16, fontWeight: '800', color: C.text },
  rankSub: { fontSize: 13, color: C.sub },
  empty: { color: C.sub, fontSize: 15 },
});
