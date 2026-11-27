import { Stack } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import TourCard from '../components/TourCard';
import { useTours } from '../lib/data';
import { C, PAGE } from '../lib/theme';

const STEPS = [
  { n: '01', title: '상담 신청', text: '가고 싶은 도시와 날짜를 남겨 주세요.' },
  { n: '02', title: '일정 정리', text: '호스트가 동선과 예산을 함께 정리해요.' },
  { n: '03', title: '맞춤 코스 전달', text: '상담 뒤에 하루 코스를 받아요.' },
];

// 1:1 컨설팅: 진행 방식과 상담 가능한 호스트 목록
export default function Consulting() {
  const list = useTours().filter((t) => t.type === 'consult').sort((a, b) => b.popularity - a.popularity);
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: '1:1 컨설팅', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 14 }}>
        <Text style={s.title}>여행 계획, 1:1로 함께 정리해요</Text>
        <Text style={s.sub}>처음 가는 도시라면 동선부터 함께 정리해요. 상담으로 하루 코스를 완성해요.</Text>
        <View style={s.steps}>
          {STEPS.map((st) => (
            <View key={st.n} style={s.step}>
              <Text style={s.n}>{st.n}</Text>
              <View style={{ flex: 1 }}>
                <Text style={s.stitle}>{st.title}</Text>
                <Text style={s.stext}>{st.text}</Text>
              </View>
            </View>
          ))}
        </View>
        <Text style={s.h2}>상담 가능한 호스트 {list.length}</Text>
        {list.map((t) => <TourCard key={t.id} t={t} />)}
        {!list.length && <Text style={s.sub}>아직 컨설팅을 여는 호스트가 없어요. 등록할 때 "여행 계획 컨설팅"을 골라 보세요</Text>}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 22, fontWeight: '900', color: C.text },
  sub: { fontSize: 15, lineHeight: 22, color: C.sub },
  steps: { gap: 10 },
  step: { flexDirection: 'row', gap: 14, alignItems: 'center', backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  n: { fontSize: 20, fontWeight: '900', color: C.main },
  stitle: { fontSize: 16, fontWeight: '800', color: C.text },
  stext: { fontSize: 14, color: C.sub },
  h2: { fontSize: 18, fontWeight: '800', color: C.text, marginTop: 6 },
});
