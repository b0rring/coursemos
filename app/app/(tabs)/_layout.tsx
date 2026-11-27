import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../lib/auth';
import { C } from '../../lib/theme';

type Icon = keyof typeof Ionicons.glyphMap;
const tab = (title: string, on: Icon, off: Icon) => ({
  title,
  tabBarIcon: ({ color, size, focused }: { color: import('react-native').ColorValue; size: number; focused: boolean }) => <Ionicons name={focused ? on : off} size={size + 2} color={color as string} />,
});

// 가운데 + 버튼: 누르면 투어 등록 / 포스트 작성 중에 고른다 (탭 화면으로 이동하지 않는다)
function PlusButton() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { user } = useAuth();
  const go = (path: '/tour/new' | '/post/new') => {
    setOpen(false);
    router.push(user ? path : '/login');
  };
  return (
    <>
      <View style={s.slot}>
        <Pressable style={({ pressed }) => [s.plus, pressed && { transform: [{ scale: 0.94 }] }]} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="새로 만들기">
          <Ionicons name="add" size={34} color="#fff" />
        </Pressable>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.dim} onPress={() => setOpen(false)}>
          <View style={s.sheet}>
            <Pressable style={s.item} onPress={() => go('/tour/new')} accessibilityRole="button">
              <View style={s.ic}><Ionicons name="map" size={24} color={C.main} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.itemText}>투어 등록</Text>
                <Text style={s.itemSub}>내가 여는 투어를 올려요</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.sub} />
            </Pressable>
            <Pressable style={s.item} onPress={() => go('/post/new')} accessibilityRole="button">
              <View style={s.ic}><Ionicons name="create" size={24} color={C.main} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.itemText}>포스트 작성</Text>
                <Text style={s.itemSub}>여행 이야기와 팁을 써요</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={C.sub} />
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// 탭: 홈, 투어, +, 채팅, 프로필
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: C.main, tabBarInactiveTintColor: C.sub, tabBarLabelStyle: { fontSize: 13, fontWeight: '700' } }}>
      <Tabs.Screen name="index" options={tab('홈', 'home', 'home-outline')} />
      <Tabs.Screen name="tours" options={tab('투어', 'map', 'map-outline')} />
      <Tabs.Screen name="add" options={{ title: '새로 만들기', tabBarButton: () => <PlusButton /> }} />
      <Tabs.Screen name="chat" options={tab('채팅', 'chatbubbles', 'chatbubbles-outline')} />
      <Tabs.Screen name="profile" options={tab('프로필', 'person', 'person-outline')} />
    </Tabs>
  );
}

const s = StyleSheet.create({
  // 탭바 위로 살짝 떠오른 둥근 사각형 버튼. 가운데 칸을 차지하고 흰 테두리와 그림자로 탭바와 구분한다.
  slot: { flex: 1, alignItems: 'center' },
  plus: { width: 60, height: 60, marginTop: -18, borderRadius: 20, borderWidth: 4, borderColor: C.card, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', shadowColor: C.main, shadowOpacity: 0.4, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
  dim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, paddingBottom: 40, gap: 8 },
  item: { minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 14, borderRadius: 16, backgroundColor: C.bg },
  ic: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' },
  itemText: { fontSize: 18, fontWeight: '800', color: C.text },
  itemSub: { fontSize: 14, color: C.sub },
});
