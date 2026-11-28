import type { Href } from 'expo-router';

// 같은 화면이 두 번 열리지 않게, 방금 열었으면 잠깐 동안 다음 이동을 무시한다 (버튼을 빠르게 두 번 눌러도 한 번만 열린다)
let last = 0;
export function go(router: { push: (href: never) => void }, href: Href) {
  const now = Date.now();
  if (now - last < 700) return;
  last = now;
  router.push(href as never);
}
