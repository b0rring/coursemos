import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import MiniTour from '../components/MiniTour';
import PostCard from '../components/PostCard';
import ProfileHead, { Reviews, Section } from '../components/ProfileHead';
import Header, { HeaderIcon } from '../components/Header';
import { useAuth } from '../lib/auth';
import { ask } from '../lib/confirm';
import { cancelApp, confirmApp, deleteTour, useApps, useFavs, useTours, when, won } from '../lib/data';
import { deletePost } from '../lib/posts';
import { deleteRequest, toggleClosed, useRequests } from '../lib/requests';
import RequestCard from '../components/RequestCard';
import { go } from '../lib/nav';
import RecordStrip from '../components/RecordStrip';
import { useRecords } from '../lib/records';
import { usePeople } from '../lib/people';
import { C, PAGE } from '../lib/theme';

// 내 프로필 탭: 등급과 소개, 받은 신청, 내가 연 투어, 신청한 투어, 내 포스트, 받은 후기
export default function Profile() {
  const { user } = useAuth();
  const router = useRouter();
  const tours = useTours();
  const apps = useApps();
  const people = usePeople();
  const [err, setErr] = useState('');

  const header = <Header title="내 프로필" right={<HeaderIcon name="settings-outline" label="설정" onPress={() => go(router, '/settings')} />} />;

  if (!user)
    return (
      <View style={{ flex: 1, backgroundColor: C.bg }}>
        {header}
        <View style={s.guest}>
          <Text style={s.h2}>로그인하면 투어를 등록하고 신청할 수 있어요</Text>
          <Pressable style={s.go} onPress={() => go(router, '/login')} accessibilityRole="button"><Text style={s.goText}>로그인</Text></Pressable>
          <Pressable style={s.line} onPress={() => go(router, '/signup')} accessibilityRole="button"><Text style={[s.goText, { color: C.main }]}>가입하기</Text></Pressable>
        </View>
      </View>
    );

  const person = people.find((x) => x.key === user.id);
  const mine = tours.filter((t) => t.hostId === user.id);
  const received = apps.filter((a) => a.status !== '취소' && mine.some((t) => t.id === a.tourId));
  const favIds = useFavs();
  const favTours = tours.filter((t) => favIds.includes(t.id));
  const cancel = async (id: string, host: boolean) => {
    if (await ask('신청을 취소할까요?', host ? '신청한 사람에게 알림이 가요' : '진행자에게 알림이 가요', '신청 취소')) cancelApp(id).catch((e) => setErr(e instanceof Error ? e.message : '취소하지 못했어요'));
  };
  const myReqs = useRequests().filter((r) => r.ownerId === user.id);
  const fail = (e: unknown) => setErr(e instanceof Error ? e.message : '처리하지 못했어요');
  const Actions = ({ onEdit, onDelete, extra }: { onEdit?: () => void; onDelete: () => void; extra?: React.ReactNode }) => (
    <View style={s.acts}>
      {extra}
      {onEdit && <Pressable style={s.act} onPress={onEdit} accessibilityRole="button"><Text style={s.actText}>수정</Text></Pressable>}
      <Pressable style={s.act} onPress={onDelete} accessibilityRole="button"><Text style={[s.actText, { color: C.warn }]}>삭제</Text></Pressable>
    </View>
  );
  const myRecs = useRecords().filter((r) => r.userId === user.id);
  const pending = received.filter((a) => a.status === '대기').length;
  const applied = apps.filter((a) => a.userId === user.id && a.status !== '취소').map((a) => ({ a, t: tours.find((t) => t.id === a.tourId) })).filter((x) => !!x.t);

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {header}
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {person && <ProfileHead p={person} me />}

        <Section title={`받은 신청 ${pending || ''}`.trim()} />
        {!!err && <Text style={s.err}>{err}</Text>}
        <View style={s.list}>
          {received.map((a) => {
            const t = mine.find((x) => x.id === a.tourId)!;
            return (
              <View key={a.id} style={s.app}>
                <View style={{ flex: 1 }}>
                  <Text style={s.appTour} numberOfLines={1}>{t.title}</Text>
                  <Text style={s.appLine}>{a.name}, {a.people}명, {won(a.amount || t.price)} 결제 완료</Text>
                </View>
                {a.status === '대기' ? (
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable style={s.cancel} onPress={() => cancel(a.id, true)} accessibilityRole="button"><Text style={s.cancelText}>취소</Text></Pressable>
                  <Pressable style={s.confirm} onPress={() => confirmApp(a.id).catch((e) => setErr(e instanceof Error ? e.message : '확정하지 못했어요'))} accessibilityRole="button"><Text style={s.confirmText}>확정</Text></Pressable>
                  </View>
                ) : (
                  <View style={{ alignItems: 'flex-end', gap: 6 }}>
                    <Text style={s.done}>확정했어요</Text>
                    <Pressable onPress={() => cancel(a.id, true)} accessibilityRole="button" hitSlop={8}><Text style={s.cancelText}>취소</Text></Pressable>
                  </View>
                )}
              </View>
            );
          })}
          {!received.length && <Text style={s.empty}>아직 받은 신청이 없어요</Text>}
        </View>

        <Section title={`내가 연 투어 ${mine.length}`} />
        <View style={s.list}>
          {mine.map((t) => (
            <View key={t.id} style={{ gap: 4 }}>
              <MiniTour t={t} sub={[when(t), won(t.price)].filter(Boolean).join('   ')} />
              <Actions
                onEdit={() => go(router, { pathname: '/tour/new', params: { edit: t.id } })}
                onDelete={async () => { if (await ask('투어를 지울까요?', '받은 신청도 함께 사라져요. 확정된 신청이 있으면 지울 수 없어요')) deleteTour(t.id).catch(fail); }}
              />
            </View>
          ))}
          {!mine.length && (
            <View style={s.emptyBox}><Ionicons name="map-outline" size={26} color={C.main} /><Text style={s.empty}>가운데 + 버튼으로 첫 투어를 등록해 보세요</Text></View>
          )}
        </View>

        <Section title={`신청한 투어 ${applied.length}`} />
        <View style={s.list}>
          {applied.map(({ a, t }) => t && (
            <View key={a.id} style={{ gap: 4 }}>
              <MiniTour t={t} sub={`${a.people}명, ${won(a.amount || t.price)}`} tag={a.status === '확정' ? '확정' : '대기'} tagTone={a.status === '확정' ? 'ok' : 'wait'} />
              <Pressable style={s.cancelRow} onPress={() => cancel(a.id, false)} accessibilityRole="button"><Text style={s.cancelText}>신청 취소</Text></Pressable>
            </View>
          ))}
          {!applied.length && <Text style={s.empty}>아직 신청한 투어가 없어요</Text>}
        </View>

        <Section title={`찜한 투어 ${favTours.length}`} />
        <View style={s.list}>
          {favTours.map((t) => <MiniTour key={t.id} t={t} sub={[t.region, when(t), won(t.price)].filter(Boolean).join('   ')} tag={t.closed ? '마감' : undefined} tagTone="wait" />)}
          {!favTours.length && <Text style={s.empty}>마음에 드는 투어의 하트를 눌러 보세요</Text>}
        </View>

        <Section title={`내 여행 기록 ${myRecs.length}`} right={<Pressable onPress={() => go(router, { pathname: '/map', params: { user: user.id } })} accessibilityRole="button" style={s.more}><Text style={s.moreText}>지도에서 보기</Text></Pressable>} />
        <RecordStrip recs={myRecs} onMap={() => go(router, { pathname: '/map', params: { user: user.id } })} />

        <Section title={`내 포스트 ${person?.posts.length ?? 0}`} right={<Pressable onPress={() => go(router, '/posts')} accessibilityRole="button" style={s.more}><Text style={s.moreText}>포스트 보기</Text></Pressable>} />
        {(person?.posts ?? []).map((p) => (
          <View key={p.id}>
            <PostCard p={p} />
            <View style={{ paddingHorizontal: PAGE }}>
              <Actions
                onEdit={() => go(router, { pathname: '/post/new', params: { edit: p.id } })}
                onDelete={async () => { if (await ask('포스트를 지울까요?', '지운 글은 되돌릴 수 없어요')) deletePost(p.id).catch(fail); }}
              />
            </View>
          </View>
        ))}
        {!person?.posts.length && <Text style={[s.empty, { paddingHorizontal: PAGE }]}>포스트를 쓰면 인기도가 올라요</Text>}

        <Section title={`내 구인글 ${myReqs.length}`} />
        {myReqs.map((r) => (
          <View key={r.id}>
            <RequestCard r={r} />
            <View style={{ paddingHorizontal: PAGE }}>
              <Actions
                extra={<Pressable style={s.act} onPress={() => toggleClosed(r.id).catch(fail)} accessibilityRole="button"><Text style={s.actText}>{r.closed ? '다시 구하기' : '구인 마감'}</Text></Pressable>}
                onDelete={async () => { if (await ask('구인글을 지울까요?', '지운 글은 되돌릴 수 없어요')) deleteRequest(r.id).catch(fail); }}
              />
            </View>
          </View>
        ))}
        {!myReqs.length && <Text style={[s.empty, { paddingHorizontal: PAGE }]}>코스를 추천받고 싶을 때 구인글을 올려 보세요</Text>}

        {person && <Reviews p={person} />}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  guest: { padding: PAGE, gap: 12 },
  h2: { fontSize: 18, fontWeight: '900', color: C.text },
  go: { height: 54, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  line: { height: 54, borderRadius: 14, borderWidth: 1.5, borderColor: C.chip, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  list: { paddingHorizontal: PAGE, gap: 8 },
  app: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: '#fff', borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 14 },
  appTour: { fontSize: 13, color: C.sub },
  appLine: { fontSize: 15, fontWeight: '800', color: C.text, marginTop: 2 },
  cancel: { height: 44, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: C.field, justifyContent: 'center' },
  cancelText: { color: C.warn, fontSize: 14, fontWeight: '800' },
  cancelRow: { alignSelf: 'flex-end', minHeight: 36, justifyContent: 'center', paddingHorizontal: 6 },
  confirm: { height: 44, paddingHorizontal: 18, borderRadius: 12, backgroundColor: C.main, justifyContent: 'center' },
  confirmText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  done: { fontSize: 13, fontWeight: '800', color: C.bizText, backgroundColor: C.bizSoft, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, overflow: 'hidden' },
  empty: { fontSize: 14, color: C.sub, textAlign: 'center', paddingVertical: 14 },
  emptyBox: { alignItems: 'center', gap: 6, padding: 18, borderRadius: 16, backgroundColor: C.mainSoft },
  err: { color: C.warn, fontSize: 14, fontWeight: '700', paddingHorizontal: PAGE, marginBottom: 6 },
  acts: { flexDirection: 'row', justifyContent: 'flex-end', gap: 4 },
  act: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 10 },
  actText: { fontSize: 14, fontWeight: '800', color: C.main },
  more: { minHeight: 44, justifyContent: 'center' },
  moreText: { fontSize: 14, fontWeight: '800', color: C.main },
});
