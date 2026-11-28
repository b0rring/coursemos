import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'react-native';
import Header from '../../components/Header';
import { photoUrl } from '../../lib/net';
import { applyTour, useTours, when, won } from '../../lib/data';
import { C, PAGE } from '../../lib/theme';

const METHODS = ['카드', '간편결제', '계좌이체'];

// 가짜 결제 화면. 실제 결제 회사와 이어지지 않고, 결제하기를 누르면 잠깐 처리하는 척한 뒤 신청이 만들어진다.
export default function Pay() {
  const { id, people } = useLocalSearchParams<{ id: string; people: string }>();
  const t = useTours().find((x) => x.id === id);
  const n = Math.max(1, Number(people) || 1);
  const router = useRouter();
  const [method, setMethod] = useState(METHODS[0]);
  const [step, setStep] = useState<'form' | 'busy' | 'done'>('form');
  const [err, setErr] = useState('');
  const [agree, setAgree] = useState(false);
  if (!t) return <View style={{ flex: 1, backgroundColor: C.bg }}><Header title="결제" /><Text style={{ padding: PAGE }}>투어를 찾을 수 없어요</Text></View>;

  const pay = async () => {
    if (!agree) return setErr('환불 규정과 개인정보 제공에 동의해 주세요');
    setErr('');
    setStep('busy');
    try {
      await new Promise((r) => setTimeout(r, 1500)); // 결제하는 척
      await applyTour(t.id, n, method);
      setStep('done');
    } catch (e) {
      setErr(e instanceof Error ? e.message : '결제하지 못했어요');
      setStep('form');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="결제" onBack={step === 'busy' ? () => {} : undefined} />
      <ScrollView contentContainerStyle={{ padding: PAGE, paddingBottom: 48, gap: 14 }}>
        {step === 'done' ? (
          <View style={s.center}>
            <Ionicons name="checkmark-circle" size={80} color={C.biz} />
            <Text style={s.big}>결제가 끝났어요</Text>
            <Text style={s.meta}>진행자에게 알림을 보냈어요. 진행자가 확정하면 다시 알려 드려요</Text>
            <Pressable style={s.go} onPress={() => router.replace({ pathname: '/tour/[id]', params: { id: t.id } })} accessibilityRole="button"><Text style={s.goText}>투어로 돌아가기</Text></Pressable>
          </View>
        ) : (
          <>
            <View style={s.test}><Ionicons name="information-circle" size={20} color={C.warn} /><Text style={s.testText}>테스트 결제예요. 실제로 돈이 빠져나가지 않아요</Text></View>
            <View style={[s.card, s.item]}>
              <View style={[s.thumb, { backgroundColor: `hsl(${t.hue},45%,82%)` }]}>{!!t.photos[0] && <Image source={{ uri: photoUrl(t.photos[0]) }} style={{ flex: 1 }} />}</View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.title} numberOfLines={2}>{t.title}</Text>
                <Text style={s.left}>{t.host} 진행</Text>
                {!!when(t) && <Text style={s.left}>{when(t)}, {n}명</Text>}
              </View>
            </View>
            <Text style={s.h2}>결제 수단</Text>
            {METHODS.map((m) => (
              <Pressable key={m} style={[s.radio, method === m && s.radioOn]} onPress={() => setMethod(m)} accessibilityRole="radio" accessibilityState={{ selected: method === m }}>
                <View style={[s.dot, method === m && s.dotOn]}>{method === m && <View style={s.dotIn} />}</View>
                <Text style={s.radioText}>{m}</Text>
              </Pressable>
            ))}
            <Text style={s.h2}>결제 금액</Text>
            <View style={s.sumBox}>
              <View style={s.sumRow}><Text style={s.left}>투어 금액</Text><Text style={s.left}>투어 1회</Text></View>
              <View style={s.rule} />
              <View style={s.sumRow}><Text style={s.sumLabel}>총 결제 금액</Text><Text style={s.sumNum}>{won(t.price)}</Text></View>
            </View>
            <Pressable style={s.agree} onPress={() => setAgree(!agree)} accessibilityRole="checkbox" accessibilityState={{ checked: agree }}>
              <View style={[s.box, agree && s.boxOn]}>{agree && <Ionicons name="checkmark" size={16} color="#fff" />}</View>
              <Text style={s.agreeText}>환불 규정과 개인정보 제공에 모두 동의해요</Text>
            </Pressable>
            {!!err && <Text style={s.err}>{err}</Text>}
            <Pressable style={[s.go, step === 'busy' && { opacity: 0.7 }]} disabled={step === 'busy'} onPress={pay} accessibilityRole="button">
              {step === 'busy' ? <ActivityIndicator color="#fff" /> : <Text style={s.goText}>{won(t.price)} 결제하기</Text>}
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  center: { alignItems: 'center', gap: 12, paddingTop: 40 },
  big: { fontSize: 26, fontWeight: '900', color: C.text },
  test: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: 12, backgroundColor: C.warnSoft },
  testText: { flex: 1, fontSize: 14, fontWeight: '700', color: C.warn },
  card: { backgroundColor: C.card, borderRadius: 16, borderWidth: 1, borderColor: C.line, padding: 16, gap: 6 },
  title: { fontSize: 18, fontWeight: '800', color: C.text },
  meta: { fontSize: 15, color: C.sub, textAlign: 'center' },
  rule: { height: 1, backgroundColor: C.line, marginVertical: 8 },
  sum: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sumLabel: { fontSize: 16, fontWeight: '700', color: C.text },
  sumNum: { fontSize: 22, fontWeight: '900', color: C.main },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  thumb: { width: 76, height: 76, borderRadius: 14, overflow: 'hidden' },
  left: { fontSize: 14, color: C.sub },
  radio: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, borderRadius: 16, borderWidth: 1, borderColor: C.field, paddingHorizontal: 16 },
  radioOn: { borderColor: C.main, backgroundColor: C.mainSoft },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  dotOn: { borderColor: C.main },
  dotIn: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.main },
  radioText: { fontSize: 16, fontWeight: '700', color: C.text },
  sumBox: { backgroundColor: C.mainSoft, borderRadius: 16, padding: 16, gap: 8 },
  sumRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  agree: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: C.main, borderColor: C.main },
  agreeText: { flex: 1, fontSize: 14, color: C.text },
  h2: { fontSize: 18, fontWeight: '800', color: C.text },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  go: { minHeight: 54, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch', marginTop: 8 },
  goText: { color: '#fff', fontSize: 18, fontWeight: '800' },
});
