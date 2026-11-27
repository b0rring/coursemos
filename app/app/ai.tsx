import { Stack } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import Chip from '../components/Chip';
import LangPicker from '../components/LangPicker';
import MatchPanel from '../components/MatchPanel';
import { organizePlan, planText, safetyCheck, translateTexts } from '../lib/api';
import { useLang } from '../lib/lang';
import { C, PAGE } from '../lib/theme';

const TABS = ['투어 매칭', '번역', '계획서 정리', '안전 감지'] as const;
type Tab = (typeof TABS)[number];

// 입력 하나를 AI에 보내고 결과 글을 보여 주는 도구 (번역, 계획서 정리, 안전 감지가 같이 쓴다)
function Tool({ ph, button, run }: { ph: string; button: string; run: (text: string) => Promise<string> }) {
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
  return (
    <View style={{ gap: 12 }}>
      <TextInput style={s.input} placeholder={ph} multiline value={text} onChangeText={setText} />
      <Pressable style={[s.go, (busy || !text.trim()) && { opacity: 0.5 }]} disabled={busy || !text.trim()} onPress={go} accessibilityRole="button">
        <Text style={s.goText}>{busy ? 'AI가 처리하고 있어요' : button}</Text>
      </Pressable>
      {!!err && <Text style={s.err}>{err}</Text>}
      {!!out && <Text style={s.out} selectable>{out}</Text>}
      <Text style={s.note}>결과는 참고용으로만 사용해 주세요.</Text>
    </View>
  );
}

// AI 도우미: 투어 매칭, 번역, 계획서 정리, 안전 감지를 한곳에서
export default function Ai() {
  const [tab, setTab] = useState<Tab>('투어 매칭');
  const lang = useLang();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'AI 도우미', headerBackTitle: '뒤로' }} />
      <ScrollView style={{ backgroundColor: C.bg }} contentContainerStyle={{ padding: PAGE, gap: 14 }} keyboardShouldPersistTaps="handled">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {TABS.map((t) => <Chip key={t} label={t} on={tab === t} onPress={() => setTab(t)} />)}
        </ScrollView>
        {tab === '투어 매칭' && <MatchPanel />}
        {tab === '번역' && (
          <>
            <LangPicker />
            <Tool ph="번역할 글을 적어 주세요" button="번역하기" run={async (t) => (await translateTexts([t], lang))[0]} />
          </>
        )}
        {tab === '계획서 정리' && <Tool ph="시간과 장소를 대충 적어 주세요. 예: 10시에 시장에서 모여서 골목 걷고 점심은 각자" button="시간표로 정리하기" run={async (t) => planText(await organizePlan('', t))} />}
        {tab === '안전 감지' && (
          <Tool
            ph="채팅에서 받은 메시지를 붙여 넣어 보세요"
            button="안전한지 확인하기"
            run={async (t) => {
              const r = await safetyCheck(t);
              if (!r) throw new Error('확인하지 못했어요. 서버 연결을 확인해 주세요');
              return r.risky ? `주의가 필요해요.\n${r.reason}` : '특별한 위험은 보이지 않아요.';
            }}
          />
        )}
      </ScrollView>
    </>
  );
}

const s = StyleSheet.create({
  input: { minHeight: 120, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, padding: 14, fontSize: 16, textAlignVertical: 'top' },
  go: { minHeight: 52, borderRadius: 14, backgroundColor: '#5B3FD0', alignItems: 'center', justifyContent: 'center' },
  goText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  err: { color: C.warn, fontSize: 15, fontWeight: '700' },
  out: { backgroundColor: C.card, borderRadius: 12, borderWidth: 1, borderColor: C.line, padding: 14, fontSize: 16, lineHeight: 24, color: C.text },
  note: { fontSize: 13, color: C.sub },
});
