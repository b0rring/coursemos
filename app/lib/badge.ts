// 인기도(내 투어의 인기도 + 내 포스트가 받은 공감)로 금·은·동 등급을 정한다. 인증은 은 등급부터 붙는다.
export const LEVELS = [
  { min: 1000, name: '금 등급', verified: true },
  { min: 500, name: '은 등급', verified: true },
  { min: 100, name: '동 등급', verified: false },
  { min: 0, name: '새내기', verified: false },
] as const;
export type Level = (typeof LEVELS)[number];

export function levelOf(popularity: number): Level {
  return LEVELS.find((l) => popularity >= l.min)!;
}

// 다음 등급까지 남은 인기도 (마지막 등급이면 null)
export function toNext(popularity: number): number | null {
  const next = [...LEVELS].reverse().find((l) => l.min > popularity);
  return next ? next.min - popularity : null;
}

// 인기도가 오르는 방법 (랭킹 화면에 보여 준다)
export const WAYS = [
  { icon: 'walk-outline', title: '투어 신청', text: '투어에 신청이 들어올 때마다 1점이 쌓여요.' },
  { icon: 'star-outline', title: '후기 평점', text: '확정된 신청자가 남긴 별점만큼 점수가 올라요.' },
  { icon: 'heart-outline', title: '포스트 공감', text: '내 포스트가 받은 공감 하나가 1점이에요.' },
] as const;

if (process.env.NODE_ENV === 'test') {
  console.assert(levelOf(0).name === '새내기' && levelOf(500).name === '은 등급' && toNext(1000) === null && toNext(90) === 10);
}
