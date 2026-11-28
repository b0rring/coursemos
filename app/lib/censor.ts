// AI 없이 돌아가는 최소한의 검열. 규칙이 정해진 개인정보를 글자 모양만으로 찾아서 보내기 전에 막는다.
// 서버(server/services/censor.py)에도 같은 규칙이 있어서 앱을 거치지 않은 요청도 막는다. 한쪽을 고치면 다른 쪽도 맞춰 고친다.
const KO: Record<string, string> = { 공: '0', 영: '0', 일: '1', 이: '2', 삼: '3', 사: '4', 오: '5', 육: '6', 륙: '6', 칠: '7', 팔: '8', 구: '9' };
const D = '[0-9공영일이삼사오육칠팔구]';
const RUN = new RegExp(`${D}(?:[\\s\\-.·_/]{0,2}${D}){8,}`, 'g');
const BANK = /계좌|은행|국민|신한|우리|하나|농협|기업|카카오뱅크|토스뱅크|케이뱅크|입금|송금|이체/;
const EMAIL = /[\w.+-]+\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)+/;
const LINK = /open\.kakao\.com|t\.me\/|line\.me|wa\.me|bit\.ly|https?:\/\//i;

export type Kind = 'rrn' | 'card' | 'phone' | 'account' | 'email' | 'link';
const MESSAGES: Record<Kind, string> = {
  rrn: '주민등록번호로 보이는 숫자는 보낼 수 없어요. 신분증 번호는 안전을 위해 어디에도 적지 말아 주세요.',
  card: '카드번호로 보이는 숫자는 보낼 수 없어요. 결제는 앱 안에서만 해 주세요.',
  phone: '전화번호는 보낼 수 없어요. 연락은 코스모스 채팅 안에서만 해 주세요.',
  account: '계좌번호로 보이는 숫자는 보낼 수 없어요. 앱 밖 송금은 사기를 당해도 보호받기 어려워요.',
  email: '이메일 주소는 보낼 수 없어요. 연락은 코스모스 채팅 안에서만 해 주세요.',
  link: '외부 메신저나 링크는 보낼 수 없어요. 연락은 코스모스 채팅 안에서만 해 주세요.',
};

const digits = (run: string) => [...run].filter((c) => /[0-9]|[가-힣]/.test(c)).map((c) => KO[c] ?? c).join('');

function kindOf(run: string, text: string): Kind | null {
  const d = digits(run);
  if (!/^\d+$/.test(d) || !/[0-9공영]/.test(run)) return null;
  const n = d.length;
  if (n === 13 && '1234'.includes(d[6]) && +d.slice(2, 4) >= 1 && +d.slice(2, 4) <= 12 && +d.slice(4, 6) >= 1 && +d.slice(4, 6) <= 31) return 'rrn';
  if (n === 16) return 'card';
  if (((n === 10 || n === 11) && d.startsWith('01')) || (n >= 9 && n <= 11 && /^0(2|[3-6]\d)/.test(d))) return 'phone';
  if (n >= 10 && n <= 14 && ((run.match(/-/g) ?? []).length >= 2 || BANK.test(text))) return 'account';
  return null;
}

// 막아야 하면 안내 글을, 아니면 빈 글을 돌려준다
export function censor(text: string): string {
  for (const m of text.matchAll(RUN)) {
    const k = kindOf(m[0], text);
    if (k) return MESSAGES[k];
  }
  if (EMAIL.test(text)) return MESSAGES.email;
  if (LINK.test(text)) return MESSAGES.link;
  return '';
}

if (process.env.NODE_ENV === 'test') {
  console.assert(censor('12월 5일 14시 30분에 만나요') === '' && censor('900101-1234567') !== '' && censor('공일공 일이삼사 오육칠팔') !== '' && censor('110-123-456789') !== '');
}
