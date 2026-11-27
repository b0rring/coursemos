import { useMemo } from 'react';
import { Tour, useTours } from './data';
import { Post, usePosts } from './posts';

// 진행자 한 사람의 활동 묶음. 계정이 있으면 이메일, 샘플 글과 투어는 이름이 열쇠다.
export type Person = { key: string; name: string; popularity: number; tours: Tour[]; posts: Post[] };

export const tourKey = (t: Tour) => t.hostEmail ?? t.host;
export const postKey = (p: Post) => p.authorEmail ?? p.author;

// 인기도 = 내 투어의 인기도 + 내 포스트가 받은 공감
export function buildPeople(tours: Tour[], posts: Post[]): Person[] {
  const map = new Map<string, Person>();
  const get = (key: string, name: string) => {
    let p = map.get(key);
    if (!p) map.set(key, (p = { key, name, popularity: 0, tours: [], posts: [] }));
    return p;
  };
  for (const t of tours) {
    const p = get(tourKey(t), t.host);
    p.tours.push(t);
    p.popularity += t.popularity;
  }
  for (const x of posts) {
    const p = get(postKey(x), x.author);
    p.posts.push(x);
    p.popularity += x.likedBy.length;
  }
  return [...map.values()].sort((a, b) => b.popularity - a.popularity);
}

export function usePeople(): Person[] {
  const tours = useTours();
  const posts = usePosts();
  return useMemo(() => buildPeople(tours, posts), [tours, posts]);
}

if (process.env.NODE_ENV === 'test') {
  const t = { id: 't', hostEmail: 'a@a.a', host: 'A', popularity: 5 } as Tour;
  const p = { id: 'p', authorEmail: 'a@a.a', author: 'A', likedBy: ['x', 'y'] } as Post;
  console.assert(buildPeople([t], [p])[0].popularity === 7);
}
