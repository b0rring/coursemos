import { go } from '../lib/nav';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hideToast, useToast } from '../lib/notify';
import { usePrefs } from '../lib/prefs';
import { C, PAGE } from '../lib/theme';

// 새 알림(신청, 확정, 메시지)이 도착하면 화면 위쪽에 잠깐 보여 주고, 누르면 그 화면으로 간다
export default function Toast() {
  const n = useToast();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { push } = usePrefs();

  useEffect(() => {
    if (!n) return;
    const t = setTimeout(hideToast, 4500);
    return () => clearTimeout(t);
  }, [n]);

  if (!n || !push) return null;
  return (
    <Pressable
      style={[s.box, { top: insets.top + 8 }]}
      onPress={() => (hideToast(), n.link && go(router, n.link as never))}
      accessibilityRole="button"
      accessibilityLabel={n.text}
    >
      <Ionicons name="notifications" size={20} color="#fff" />
      <Text style={s.text} numberOfLines={2}>{n.text}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  box: { position: 'absolute', left: PAGE, right: PAGE, zIndex: 100, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: C.text, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 10 },
  text: { flex: 1, color: '#fff', fontSize: 14, fontWeight: '700', lineHeight: 20 },
});
