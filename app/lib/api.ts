const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';

export type PlanResult = { items: { time: string; text: string }[]; tips: string[] };

// 대충 적은 일정을 AI가 시간표로 정리한다. 실패하면 안내 글을 던진다.
export async function organizePlan(title: string, text: string): Promise<PlanResult> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 40000);
  try {
    const r = await fetch(`${BASE}/plan`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, text }), signal: ctl.signal });
    if (r.status === 422) throw new Error('일정을 알아보지 못했어요. 시간과 장소를 조금 더 적어 주세요');
    if (!r.ok) throw new Error('AI 정리에 실패했어요. 잠시 뒤에 다시 시도해 주세요');
    return await r.json();
  } catch (e) {
    if (e instanceof Error && !/Network|abort|fetch/i.test(e.message)) throw e;
    throw new Error('서버에 연결하지 못했어요. 인터넷을 확인해 주세요');
  } finally {
    clearTimeout(timer);
  }
}

export const planText = (r: PlanResult) =>
  r.items.map((i) => (i.time ? `${i.time} ${i.text}` : i.text)).join('\n') + (r.tips.length ? '\n\n알아 두세요\n' + r.tips.map((t) => `- ${t}`).join('\n') : '');

// 채팅 메시지가 위험한지 AI가 살핀다. 실패해도 채팅을 막지 않도록 null을 돌려준다.
export async function checkSafety(text: string): Promise<string | null> {
  try {
    const r = await fetch(`${BASE}/safety`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    if (!r.ok) return null;
    const d = await r.json();
    return d.risky && d.reason ? String(d.reason) : null;
  } catch {
    return null;
  }
}

// 글 여러 개를 target 언어(en, ja, zh, ko)로 번역한다. 실패하면 안내 글을 던진다.
export async function translateTexts(texts: string[], target: string): Promise<string[]> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 40000);
  try {
    const r = await fetch(`${BASE}/translate`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ texts, target }), signal: ctl.signal });
    if (!r.ok) throw new Error('번역에 실패했어요. 잠시 뒤에 다시 시도해 주세요');
    const d = await r.json();
    return d.items as string[];
  } catch (e) {
    if (e instanceof Error && e.message.startsWith('번역에')) throw e;
    throw new Error('서버에 연결하지 못했어요. 인터넷을 확인해 주세요');
  } finally {
    clearTimeout(timer);
  }
}

export type Pick = { id: string; reason: string };

// 원하는 여행을 적으면 AI가 투어 목록에서 잘 맞는 것을 골라 이유와 함께 돌려준다.
export async function matchTours(query: string, tours: { id: string; type: string; region: string; price: number; days: string; title: string; plan: string }[]): Promise<Pick[]> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 40000);
  try {
    const r = await fetch(`${BASE}/match`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ query, tours }), signal: ctl.signal });
    if (r.status === 422) throw new Error('원하는 여행을 적어 주세요');
    if (!r.ok) throw new Error('추천에 실패했어요. 잠시 뒤에 다시 시도해 주세요');
    return (await r.json()).picks as Pick[];
  } catch (e) {
    if (e instanceof Error && (e.message.startsWith('추천에') || e.message.startsWith('원하는'))) throw e;
    throw new Error('서버에 연결하지 못했어요. 인터넷을 확인해 주세요');
  } finally {
    clearTimeout(timer);
  }
}

let kakaoKey: string | null = null;
// 카카오 지도 JS 키를 서버에서 받는다 (한 번 받으면 기억). 없으면 빈 글.
export async function getKakaoKey(): Promise<string> {
  if (kakaoKey) return kakaoKey;
  try {
    const r = await fetch(`${BASE}/config`);
    if (r.ok) kakaoKey = String((await r.json()).kakaoKey || '');
  } catch {}
  return kakaoKey ?? '';
}

// 메시지가 위험한지 알려 준다. AI를 쓸 수 없으면 null.
export async function safetyCheck(text: string): Promise<{ risky: boolean; reason: string } | null> {
  try {
    const r = await fetch(`${BASE}/safety`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) });
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}
