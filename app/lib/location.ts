import * as Location from 'expo-location';
import { Platform } from 'react-native';

export type Pos = { lat: number; lng: number };

// 내 위치를 한 번 읽는다. 권한이 없거나 꺼져 있으면 이유를 글로 던진다.
export async function myPos(): Promise<Pos> {
  const perm = await Location.requestForegroundPermissionsAsync();
  if (perm.status !== 'granted') throw new Error('위치 권한을 허용해 주세요. 설정에서 바꿀 수 있어요');
  if (Platform.OS !== 'web' && !(await Location.hasServicesEnabledAsync())) throw new Error('휴대폰의 위치 서비스를 켜 주세요');
  const p = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return { lat: p.coords.latitude, lng: p.coords.longitude };
}

// 두 곳 사이의 거리 (km, 직선)
export function km(a: Pos, b: Pos): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export const kmText = (d: number) => (d < 1 ? `${Math.round(d * 10) * 100}m` : d < 10 ? `${d.toFixed(1)}km` : `${Math.round(d)}km`);

if (process.env.NODE_ENV === 'test') console.assert(Math.round(km({ lat: 37.5665, lng: 126.978 }, { lat: 35.1796, lng: 129.0756 })) === 325);
