import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useAuth } from './auth';
import { myPos } from './location';
import { api, loadToken } from './net';
import { setPref, usePrefs } from './prefs';

// 마지막 위치 저장: 설정에서 켠 사람만. 앱이 켜져 있는 동안 계속 따라가며 서버에 한 건으로 덮어쓰고,
// 앱을 닫아도 이어서 받는 백그라운드 추적은 실제로 빌드한 앱에서만 된다 (Expo Go에서는 조용히 건너뛴다).
const TASK = 'coursemos-last-position';
let sentAt = 0;

const send = async (lat: number, lng: number) => {
  if (Date.now() - sentAt < 30000) return; // 30초 안에 또 보내지 않는다
  sentAt = Date.now();
  await api('/me/location', { body: { lat, lng } });
};

// 앱이 닫혀 있을 때 시스템이 깨워서 부른다. 이때는 로그인 정보부터 다시 읽어야 한다.
if (Platform.OS !== 'web') {
  TaskManager.defineTask(TASK, async ({ data }: TaskManager.TaskManagerTaskBody<{ locations?: Location.LocationObject[] }>) => {
    const l = data?.locations?.[data.locations.length - 1];
    if (!l) return;
    await loadToken();
    await send(l.coords.latitude, l.coords.longitude).catch(() => {});
  });
}

async function startBackground() {
  try {
    if (Platform.OS === 'web' || (await TaskManager.isTaskRegisteredAsync(TASK)) === true && (await Location.hasStartedLocationUpdatesAsync(TASK))) return;
    const bg = await Location.requestBackgroundPermissionsAsync();
    if (bg.status !== 'granted') return;
    await Location.startLocationUpdatesAsync(TASK, {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 120000,
      distanceInterval: 100,
      pausesUpdatesAutomatically: true,
      showsBackgroundLocationIndicator: true,
      foregroundService: { notificationTitle: 'coursemos', notificationBody: '안전을 위해 마지막 위치를 저장하고 있어요' },
    });
  } catch {
    // Expo Go 등 백그라운드 추적을 못 쓰는 환경: 앱이 켜져 있는 동안의 추적만 쓴다
  }
}

async function stopBackground() {
  try {
    if (Platform.OS !== 'web' && (await Location.hasStartedLocationUpdatesAsync(TASK))) await Location.stopLocationUpdatesAsync(TASK);
  } catch {}
}

export async function setShareLast(on: boolean) {
  if (on) {
    const p = await myPos(); // 권한이 없으면 여기서 이유와 함께 실패해서 켜지지 않는다
    sentAt = 0;
    await send(p.lat, p.lng);
  } else {
    await stopBackground();
    await api('/me/location', { method: 'DELETE' });
  }
  setPref('shareLast', on);
}

// 켜져 있으면 앱이 열려 있는 동안 위치를 계속 따라가며 보낸다
export function useLastPos() {
  const { user } = useAuth();
  const { shareLast } = usePrefs();
  useEffect(() => {
    if (!user || !shareLast) return;
    let watch: Location.LocationSubscription | null = null;
    let dead = false;
    (async () => {
      try {
        const w = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 60000, distanceInterval: 50 }, (l) => void send(l.coords.latitude, l.coords.longitude).catch(() => {}));
        if (dead) w.remove();
        else watch = w;
      } catch {}
      startBackground();
    })();
    return () => {
      dead = true;
      watch?.remove();
    };
  }, [user?.id, shareLast]); // eslint-disable-line react-hooks/exhaustive-deps
}
