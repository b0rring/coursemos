// 랭킹 뱃지: 코스모스 꽃은 8잎이라서 인기도에 따라 1잎에서 8잎까지, 잎이 늘수록 색도 바뀐다.
// 인기도 = 내 투어의 인기도 + 내 포스트가 받은 공감. 5잎부터 인증 표시가 붙는다.
export const LEVELS = [
  { petals: 8, min: 2000, color: '#F5A524', verified: true },
  { petals: 7, min: 1200, color: '#E8457D', verified: true },
  { petals: 6, min: 800, color: '#A04FD0', verified: true },
  { petals: 5, min: 500, color: '#5C6BD6', verified: true },
  { petals: 4, min: 300, color: '#38A8F0', verified: false },
  { petals: 3, min: 150, color: '#35B6A3', verified: false },
  { petals: 2, min: 50, color: '#8FD17A', verified: false },
  { petals: 1, min: 0, color: '#B0B7C3', verified: false },
] as const;
export type Level = (typeof LEVELS)[number] & { name: string };

export function levelOf(popularity: number): Level {
  const l = LEVELS.find((x) => popularity >= x.min)!;
  return { ...l, name: `${l.petals}잎` };
}

// 다음 잎까지 남은 인기도 (8잎이면 null)
export function toNext(popularity: number): number | null {
  const next = [...LEVELS].reverse().find((l) => l.min > popularity);
  return next ? next.min - popularity : null;
}

// 인기도가 오르는 방법 (랭킹 화면에 보여 준다)
export const WAYS = [
  { icon: 'checkmark-circle-outline', title: '확정된 신청', text: '진행자가 신청을 확정할 때마다 1점이 쌓여요.' },
  { icon: 'star-outline', title: '후기 평점', text: '확정된 신청자가 남긴 별점만큼 점수가 올라요.' },
  { icon: 'heart-outline', title: '포스트 공감', text: '내 포스트가 받은 공감 하나가 1점이에요.' },
] as const;

if (process.env.NODE_ENV === 'test') {
  console.assert(levelOf(0).petals === 1 && levelOf(500).petals === 5 && levelOf(5000).petals === 8 && toNext(2000) === null && toNext(40) === 10);
}
