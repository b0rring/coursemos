// 인기도(내 투어들의 인기도 합)로 등급을 정한다. 사업자 마크는 투어마다 따로 붙는다.
export const LEVELS = [
  { min: 1000, name: '로컬 마스터', verified: true },
  { min: 500, name: '인증 로컬', verified: true },
  { min: 100, name: '동네 친구', verified: false },
  { min: 0, name: '새내기', verified: false },
] as const;

export function levelOf(popularity: number) {
  return LEVELS.find((l) => popularity >= l.min)!;
}

// 다음 등급까지 남은 인기도 (마지막 등급이면 null)
export function toNext(popularity: number): number | null {
  const next = [...LEVELS].reverse().find((l) => l.min > popularity);
  return next ? next.min - popularity : null;
}

if (process.env.NODE_ENV === 'test') {
  console.assert(levelOf(0).name === '새내기' && levelOf(500).name === '인증 로컬' && toNext(1000) === null && toNext(90) === 10);
}
