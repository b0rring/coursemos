import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Chip from '../components/Chip';
import Header from '../components/Header';
import MatchPanel from '../components/MatchPanel';
import { censor } from '../lib/censor';
import { organizePlan, planText, safetyCheck } from '../lib/api';
import { C, PAGE } from '../lib/theme';

const TABS = ['투어 매칭', '계획서 정리', '안전 감지'] as const;
type Tab = (typeof TABS)[number];

// 입력 하나를 AI에 보내고 결과 글을 보여 주는 도구 (계획서 정리, 안전 감지가 같이 쓴다)
function Tool({ title, sub, ph, button, run, danger }: { title: string; sub: string; ph: string; button: string; run: (text: string) => Promise<string>; danger?: (out: string) => boolean }) {
  const [text, setText] = useState('');
  const [out, setOut] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setErr('');
    setOut('');
    setBusy(true);
    try {
      setOut(await run(text.trim()));
    } catch (e) {
      setErr(e instanceof Error ? e.message : '처리하지 못했어요');
    }
    setBusy(false);
  };
  const warn = !!out && !!danger?.(out);
  return (
    <View style={{ gap: 12 }}>
      <Text style={s.h2}>{title}</Text>
      <Text style={s.sub}>{sub}</Text>
      <TextInput style={s.input} placeholder={ph} placeholderTextColor={C.sub} multiline value={text} onChangeText={setText} />
      <Pressable style={[s.go, (busy || !text.trim()) && { opacity: 0.5 }]} disabled={busy || !text.trim()} onPress={go} accessibilityRole="button">
        <Text style={s.goText}>{busy ? 'AI가 처리하고 있어요' : button}</Text>
      </Pressable>
      {!!err && <Text style={s.err}>{err}</Text>}
      {!!out && (
        <View style={warn ? s.warnBox : s.out}>
          <Text style={[s.outText, warn && { color: C.warnText }]} selectable>{out}</Text>
        </View>
      )}
      <Text style={s.note}>결과는 참고용으로만 사용해 주세요.</Text>
    </View>
  );
}

// AI 도우미: 투어 매칭, 계획서 정리, 안전 감지를 한곳에서
export default function Ai() {
  const [tab, setTab] = useState<Tab>('투어 매칭');
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <Header title="AI 도우미" />
      <ScrollView contentContainerStyle={{ padding: PAGE, paddingBottom: 48, gap: 14 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {TABS.map((t) => <Chip key={t} label={t} tone="dark" on={tab === t} onPress={() => setTab(t)} />)}
        </View>
        {tab === '투어 매칭' && <MatchPanel />}
        {tab === '계획서 정리' && (
          <Tool
            title="계획서를 시간표로"
            sub="시간과 장소를 대충 적으면 일정표로 정리해요. 투어 등록 화면에서도 쓸 수 있어요."
            ph="예: 10시에 시장에서 모여서 골목 걷고 점심은 각자"
            button="시간표로 정리하기"
            run={async (t) => {
              try {
                return planText(await organizePlan('', t));
              } catch {
                throw new Error('지금은 AI를 쓸 수 없어요. 투어 등록 화면에서 일정을 직접 작성해 주세요');
              }
            }}
          />
        )}
        {tab === '안전 감지' && (
          <Tool
            title="이 메시지, 괜찮을까요?"
            sub="채팅에서는 자동으로 확인해요. 여기서는 직접 붙여 넣어 확인할 수 있어요."
            ph="채팅에서 받은 메시지를 붙여 넣어 보세요"
            button="안전한지 확인하기"
            danger={(o) => o.startsWith('주의')}
            run={async (t) => {
              const r = await safetyCheck(t);
              if (!r) {
                // AI나 서버에 닿지 않으면 앱 안의 규칙으로만 확인한다
                const bad = censor(t);
                return bad ? `주의가 필요해요.\n${bad}` : 'AI를 쓸 수 없어서 규칙으로만 확인했어요. 전화번호, 계좌번호, 주민등록번호 같은 것은 보이지 않아요.';
              }
              return r.risky ? `주의가 필요해요.\n${r.reason}` : '특별한 위험은 보이지 않아요.';
            }}
          />
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  h2: { fontSize: 22, fontWeight: '900', letterSpacing: -0.4, color: C.text },
  sub: { fontSize: 14, color: C.sub },
  input: { minHeight: 120, borderRadius: 16, borderWidth: 1.5, borderColor: C.chip, backgroundColor: C.card, padding: 14, fontSize: 15, lineHeight: 22, color: C.text, textAlignVertical: 'top' },
  go: { height: 54, borderRadius: 14, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  out: { backgroundColor: C.card, borderRadius: 14, borderWidth: 1, borderColor: C.line, padding: 14 },
  warnBox: { backgroundColor: C.warnSoft, borderRadius: 14, padding: 14 },
  outText: { fontSize: 15, lineHeight: 23, color: C.body },
  note: { fontSize: 12, color: C.sub },
});
