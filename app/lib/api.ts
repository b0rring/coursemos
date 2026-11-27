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
