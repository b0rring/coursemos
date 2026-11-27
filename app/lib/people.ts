import { useMemo } from 'react';
import { Tour, useTours } from './data';
import { Post, usePosts } from './posts';
import { useStore } from './state';
import type { PublicUser } from './types';

// 사용자 한 사람의 활동 묶음. 열쇠는 사용자 id다.
export type Person = { key: string; name: string; bio: string; avatar: string; done: number; popularity: number; tours: Tour[]; posts: Post[] };

export const tourKey = (t: Tour) => t.hostId;
export const postKey = (p: Post) => p.authorId;

// 인기도 = 내 투어의 인기도 + 내 포스트가 받은 공감
export function buildPeople(users: PublicUser[], tours: Tour[], posts: Post[]): Person[] {
  const map = new Map<string, Person>(users.map((u) => [u.id, { key: u.id, name: u.name, bio: u.bio, avatar: u.avatar, done: u.done, popularity: 0, tours: [], posts: [] }]));
  for (const t of tours) {
    const p = map.get(tourKey(t));
    if (p) (p.tours.push(t), (p.popularity += t.popularity));
  }
  for (const x of posts) {
    const p = map.get(postKey(x));
    if (p) (p.posts.push(x), (p.popularity += x.likedBy.length));
  }
  return [...map.values()].sort((a, b) => b.popularity - a.popularity);
}

export function usePeople(): Person[] {
  const users = useStore('users');
  const tours = useTours();
  const posts = usePosts();
  return useMemo(() => buildPeople(users, tours, posts), [users, tours, posts]);
}
