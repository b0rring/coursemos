import type { Post, Review, Tour } from './types';

// 인기 점수: 쌓인 반응에 최근일수록 가중을 준다. 오래된 인기 글이 계속 위에 남지 않게 14일마다 절반으로 줄인다.
const half = (ageMs: number) => 0.5 ** (Math.max(ageMs, 0) / (14 * 86400000));

// 투어: 확정된 신청 3점, 찜 2점, 후기 별점 합 1점. 날짜가 있는 투어는 올린 날이 아니라 진행일이 가까울수록 높다.
export function tourScore(t: Tour, reviews: Review[], now = Date.now()): number {
  const stars = reviews.filter((r) => r.tourId === t.id).reduce((a, r) => a + r.rating, 0);
  const raw = t.popularity * 3 + (t.favs ?? 0) * 2 + stars;
  const when = t.date ? new Date(t.date + 'T00:00:00').getTime() : now;
  const away = Math.abs(when - now); // 진행일이 멀수록 덜 뜬다 (이미 지난 투어도 마찬가지)
  return (raw + 1) * half(away) * (t.closed ? 0.3 : 1); // 마감된 투어는 뒤로
}

// 포스트: 공감 2점, 댓글 1.5점, 올린 지 오래될수록 줄어든다
export function postScore(p: Post, now = Date.now()): number {
  return (p.likedBy.length * 2 + p.comments.length * 1.5 + 1) * half(now - p.at);
}

if (process.env.NODE_ENV === 'test') console.assert(half(0) === 1 && Math.abs(half(14 * 86400000) - 0.5) < 1e-9);
