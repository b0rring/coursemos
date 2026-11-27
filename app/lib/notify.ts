import { api } from './net';
import { get, patch, useStore } from './state';

export const useNotes = () => useStore('notes');
export const useToast = () => useStore('toast');
export const useOnline = () => useStore('online');

export async function readAll() {
  patch({ notes: get().notes.map((n) => ({ ...n, read: true })) });
  await api('/notifications/read', { body: {} }).catch(() => {});
}

export const hideToast = () => patch({ toast: null });
