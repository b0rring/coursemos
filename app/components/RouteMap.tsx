import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { WebView, WebViewMessageEvent } from 'react-native-webview';
import { getKakaoKey } from '../lib/api';
import type { Stop } from '../lib/data';
import { C } from '../lib/theme';

export type Place = { name: string; address: string; lat: number; lng: number };
export type RouteMapHandle = { search: (q: string) => void; goTo: (lat: number, lng: number) => void };
type Props = {
  stops: Stop[];
  height?: number;
  onAdd?: (lat: number, lng: number, name?: string) => void; // 주면 지도를 눌러 장소를 더할 수 있다
  onNotFound?: () => void; // search로 찾지 못했을 때
  onResults?: (items: Place[]) => void; // search 결과 후보들 (주면 첫 결과를 바로 찍지 않고 고르게 한다)
};

// 카카오 지도 페이지. 장소마다 번호 핀을 올리고 순서대로 선으로 잇는다.
const page = (key: string, editable: boolean) => `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>html,body,#map{margin:0;width:100%;height:100%}
.pin{width:30px;height:30px;border-radius:15px;background:#1F6FEB;border:2px solid #fff;color:#fff;font:900 14px sans-serif;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.4)}</style>
<script src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${key}&libraries=services&autoload=false"></script></head>
<body><div id="map"></div><script>
const send = (o) => window.ReactNativeWebView.postMessage(JSON.stringify(o));
let map, line, overlays = [], ps;
kakao.maps.load(function () {
  map = new kakao.maps.Map(document.getElementById('map'), { center: new kakao.maps.LatLng(36.4, 127.8), level: 13 });
  ps = new kakao.maps.services.Places();
  ${editable ? "kakao.maps.event.addListener(map, 'click', (e) => send({ type: 'add', lat: e.latLng.getLat(), lng: e.latLng.getLng() }));" : ''}
  send({ type: 'ready' });
});
window.setStops = function (stops) {
  overlays.forEach((o) => o.setMap(null));
  overlays = [];
  if (line) line.setMap(null);
  const path = stops.map((s) => new kakao.maps.LatLng(s.lat, s.lng));
  stops.forEach((s, i) => {
    const o = new kakao.maps.CustomOverlay({ position: path[i], content: '<div class="pin">' + (i + 1) + '</div>', yAnchor: 0.5 });
    o.setMap(map);
    overlays.push(o);
  });
  if (path.length > 1) {
    line = new kakao.maps.Polyline({ path, strokeWeight: 5, strokeColor: '#1F6FEB', strokeOpacity: 0.9 });
    line.setMap(map);
    const b = new kakao.maps.LatLngBounds();
    path.forEach((p) => b.extend(p));
    map.setBounds(b, 60, 60, 60, 60);
  } else if (path.length === 1) {
    map.setLevel(4);
    map.setCenter(path[0]);
  }
};
let me;
window.goTo = function (lat, lng) {
  const p = new kakao.maps.LatLng(lat, lng);
  if (me) me.setMap(null);
  me = new kakao.maps.CustomOverlay({ position: p, content: '<div style="width:18px;height:18px;border-radius:9px;background:#6A3FC4;border:3px solid #fff;box-shadow:0 0 0 6px rgba(106,63,196,.25)"></div>', yAnchor: 0.5 });
  me.setMap(map);
  map.setLevel(5);
  map.setCenter(p);
};
window.search = function (q) {
  ps.keywordSearch(q, (data, status) => {
    if (status === kakao.maps.services.Status.OK && data.length) send({ type: 'results', items: data.slice(0, 15).map((d) => ({ name: d.place_name, address: d.road_address_name || d.address_name, lat: Number(d.y), lng: Number(d.x) })) });
    else send({ type: 'notfound' });
  });
};
</script></body></html>`;

const RouteMap = forwardRef<RouteMapHandle, Props>(function RouteMap({ stops, height = 260, onAdd, onNotFound, onResults }, ref) {
  const web = useRef<{ injectJavaScript: (s: string) => void } | null>(null);
  const [key, setKey] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const cb = useRef({ onAdd, onNotFound, onResults });
  cb.current = { onAdd, onNotFound, onResults };

  useEffect(() => {
    getKakaoKey().then(setKey);
  }, []);

  // 장소의 위치가 바뀔 때만 다시 그린다 (이름만 고칠 때는 그대로 둔다)
  const coords = stops.map((s) => `${s.lat},${s.lng}`).join('|');
  useEffect(() => {
    if (ready) web.current?.injectJavaScript(`window.setStops(${JSON.stringify(stops.map((s) => ({ lat: s.lat, lng: s.lng })))});true;`);
  }, [ready, coords]); // eslint-disable-line react-hooks/exhaustive-deps

  useImperativeHandle(ref, () => ({
    search: (q) => web.current?.injectJavaScript(`window.search(${JSON.stringify(q)});true;`),
    goTo: (lat, lng) => web.current?.injectJavaScript(`window.goTo(${lat},${lng});true;`),
  }));

  const html = useMemo(() => (key ? page(key, !!onAdd) : ''), [key, !!onAdd]); // eslint-disable-line react-hooks/exhaustive-deps

  const onMessage = (e: WebViewMessageEvent) => {
    try {
      const m = JSON.parse(e.nativeEvent.data);
      if (m.type === 'ready') setReady(true);
      else if (m.type === 'add' || m.type === 'found') cb.current.onAdd?.(m.lat, m.lng, m.name);
      else if (m.type === 'results') (cb.current.onResults ? cb.current.onResults(m.items) : cb.current.onAdd?.(m.items[0].lat, m.items[0].lng, m.items[0].name));
      else if (m.type === 'notfound') cb.current.onNotFound?.();
    } catch {}
  };

  return (
    <View style={[s.box, { height }]}>
      {key === null ? (
        <Text style={s.note}>지도를 불러오고 있어요</Text>
      ) : !key ? (
        <Text style={s.note}>지도 키가 없어요. 서버 설정(KAKAO_JS_KEY)을 확인해 주세요</Text>
      ) : (
        <WebView ref={web as never} style={{ flex: 1 }} originWhitelist={['*']} source={{ html, baseUrl: 'http://localhost' }} onMessage={onMessage} javaScriptEnabled domStorageEnabled scrollEnabled={false} />
      )}
      {!!onAdd && ready && !stops.length && (
        <View pointerEvents="none" style={s.hint}><Text style={s.hintText}>지도를 눌러 첫 장소를 찍어 보세요</Text></View>
      )}
    </View>
  );
});
export default RouteMap;

const s = StyleSheet.create({
  box: { borderRadius: 14, overflow: 'hidden', backgroundColor: C.line },
  note: { padding: 20, textAlign: 'center', color: C.sub, fontSize: 14 },
  hint: { position: 'absolute', top: 10, alignSelf: 'center', backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  hintText: { color: '#fff', fontSize: 13, fontWeight: '700' },
});
