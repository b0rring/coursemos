import { api, uploadPhoto } from './net';
import { useStore } from './state';
import { refreshAll } from './sync';
import type { Kind } from './types';

export { KINDS } from './types';
export type { Comment, Kind, Post } from './types';

export const usePosts = () => useStore('posts');

export async function addPost(p: { title: string; kind: Kind; body: string; photos: string[]; region: string; tags: string[] }): Promise<string> {
  const photos = await Promise.all(p.photos.map(uploadPhoto));
  const r = await api<{ id: string }>('/posts', { body: { ...p, photos } });
  await refreshAll();
  return r.id;
}

export async function updatePost(id: string, p: { title: string; kind: Kind; body: string; photos: string[]; region: string; tags: string[] }) {
  const photos = await Promise.all(p.photos.map(uploadPhoto));
  await api(`/posts/${id}`, { method: 'PUT', body: { ...p, photos } });
  await refreshAll();
}

export async function deletePost(id: string) {
  await api(`/posts/${id}`, { method: 'DELETE' });
  await refreshAll();
}

export async function toggleLike(id: string) {
  await api(`/posts/${id}/like`, { body: {} });
  await refreshAll();
}

export async function addComment(id: string, text: string) {
  await api(`/posts/${id}/comments`, { body: { text } });
  await refreshAll();
}

export const ago = (t: number) => {
  const m = Math.floor((Date.now() - t) / 60000);
  return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`;
};
