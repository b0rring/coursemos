import AsyncStorage from '@react-native-async-storage/async-storage';

export const BASE = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:8000';
const TOKEN_KEY = 'coursemos.token.v1';

let token = '';
export const getToken = () => token;
export async function loadToken(): Promise<string> {
  token = (await AsyncStorage.getItem(TOKEN_KEY).catch(() => null)) ?? '';
  return token;
}
export function setToken(t: string) {
  token = t;
  (t ? AsyncStorage.setItem(TOKEN_KEY, t) : AsyncStorage.removeItem(TOKEN_KEY)).catch(() => {});
}

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

// 서버 호출. 실패하면 사람이 읽을 수 있는 안내를 담은 ApiError를 던진다.
export async function api<T = unknown>(path: string, opts: { method?: string; body?: unknown } = {}): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 20000);
  try {
    const r = await fetch(BASE + path, {
      method: opts.method ?? (opts.body !== undefined ? 'POST' : 'GET'),
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: ctl.signal,
    });
    if (!r.ok) {
      const d = await r.json().catch(() => ({}));
      throw new ApiError(typeof d.detail === 'string' ? d.detail : '처리하지 못했어요. 잠시 뒤에 다시 시도해 주세요', r.status);
    }
    return (await r.json()) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError('서버에 연결하지 못했어요. 인터넷을 확인해 주세요', 0);
  } finally {
    clearTimeout(timer);
  }
}

// 서버에 올린 사진은 /files/...로 저장돼 있어서 서버 주소를 붙여 보여 준다
export const photoUrl = (u: string) => (u.startsWith('/') ? BASE + u : u);

// 동영상은 파일 끝(.mp4 .mov .m4v)으로 알아본다
export const isVideo = (u: string) => /\.(mp4|mov|m4v)$/i.test(u.split('?')[0]);

// 폰 안의 사진이나 동영상을 서버에 올리고 주소(/files/...)를 돌려준다. 이미 올린 사진이면 그대로 둔다.
export function uploadPhoto(uri: string): Promise<string> {
  if (uri.startsWith('/files/')) return Promise.resolve(uri);
  const video = isVideo(uri);
  const form = new FormData();
  form.append('file', { uri, name: video ? 'clip' + (uri.match(/\.(mp4|mov|m4v)$/i)?.[0] ?? '.mp4') : 'photo.jpg', type: video ? 'video/mp4' : 'image/jpeg' } as unknown as Blob);
  // fetch는 버전에 따라 폰 안 파일을 파일로 보내지 못해서(서버가 422로 거절), 이 방식은 항상 되는 XMLHttpRequest로 올린다
  return new Promise((resolve, reject) => {
    const x = new XMLHttpRequest();
    x.open('POST', BASE + '/upload');
    if (token) x.setRequestHeader('Authorization', 'Bearer ' + token);
    x.timeout = 120000;
    x.onload = () => {
      if (x.status >= 200 && x.status < 300) {
        try {
          return resolve(JSON.parse(x.responseText).url as string);
        } catch {}
      }
      reject(new ApiError(x.status === 413 ? '파일이 너무 커요. 사진은 8MB, 동영상은 50MB까지예요' : '올리지 못했어요. 다시 시도해 주세요', x.status));
    };
    x.onerror = x.ontimeout = () => reject(new ApiError('서버에 연결하지 못했어요. 인터넷을 확인해 주세요', 0));
    x.send(form);
  });
}
