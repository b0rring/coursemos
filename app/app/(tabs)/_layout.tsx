import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../lib/auth';
import { useRooms } from '../../lib/chat';
import { go } from '../../lib/nav';
import { C } from '../../lib/theme';

type Icon = keyof typeof Ionicons.glyphMap;
const tab = (title: string, on: Icon, off: Icon) => ({
  title,
  tabBarIcon: ({ color, size, focused }: { color: import('react-native').ColorValue; size: number; focused: boolean }) => (
    <Ionicons name={focused ? on : off} size={size} color={color as string} />
  ),
});

// 가운데 + 버튼: 누르면 아래에서 "새로 만들기" 시트가 올라와 투어 등록 / 포스트 작성 중에 고른다
function PlusButton() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { user } = useAuth();
  const bottom = useSafeAreaInsets().bottom;
  const pick = (path: '/tour/new' | '/post/new' | '/request/new') => {
    setOpen(false);
    go(router, user ? path : '/login');
  };
  const Item = ({ icon, title, sub, path }: { icon: Icon; title: string; sub: string; path: '/tour/new' | '/post/new' | '/request/new' }) => (
    <Pressable style={s.item} onPress={() => pick(path)} accessibilityRole="button">
      <View style={s.ic}><Ionicons name={icon} size={24} color={C.main} /></View>
      <View style={{ flex: 1 }}>
        <Text style={s.itemText}>{title}</Text>
        <Text style={s.itemSub}>{sub}</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={C.sub} />
    </Pressable>
  );
  return (
    <>
      <View style={s.slot}>
        <Pressable style={({ pressed }) => [s.plus, pressed && { transform: [{ scale: 0.94 }] }]} onPress={() => setOpen(true)} accessibilityRole="button" accessibilityLabel="새로 만들기">
          <Ionicons name="add" size={30} color="#fff" />
        </Pressable>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={s.dim} onPress={() => setOpen(false)}>
          <Pressable style={[s.sheet, { paddingBottom: Math.max(bottom, 16) + 18 }]} onPress={() => {}}>
            <View style={s.grab} />
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>새로 만들기</Text>
              <Pressable style={s.close} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel="닫기"><Ionicons name="close" size={22} color={C.sub} /></Pressable>
            </View>
            <Item icon="map-outline" title="투어 등록" sub="내가 여는 투어를 올려요" path="/tour/new" />
            <Item icon="create-outline" title="포스트 작성" sub="여행 이야기와 팁을 써요" path="/post/new" />
            <Item icon="search-outline" title="코스 구인글" sub="가고 싶은 동네의 코스를 부탁해요" path="/request/new" />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

// 탭: 홈, 투어, +, 채팅, 포스트 (프로필은 화면 우측 상단 프로필 이미지로 연다)
export default function TabsLayout() {
  const unread = useRooms().reduce((n, r) => n + r.unread, 0);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.main,
        tabBarInactiveTintColor: C.sub,
        tabBarLabelStyle: { fontSize: 11, fontWeight: '800' },
        tabBarStyle: { backgroundColor: C.card, borderTopColor: C.line },
      }}
    >
      <Tabs.Screen name="index" options={tab('홈', 'home', 'home-outline')} />
      <Tabs.Screen name="tours" options={tab('투어', 'compass', 'compass-outline')} />
      <Tabs.Screen name="add" options={{ title: '새로 만들기', tabBarButton: () => <PlusButton /> }} />
      <Tabs.Screen
        name="chat"
        options={{ ...tab('채팅', 'chatbubble', 'chatbubble-outline'), tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined, tabBarBadgeStyle: { backgroundColor: C.main, color: '#fff' } }}
      />
      <Tabs.Screen name="posts" options={tab('포스트', 'images', 'images-outline')} />
    </Tabs>
  );
}

const s = StyleSheet.create({
  slot: { flex: 1, alignItems: 'center' },
  plus: { width: 56, height: 56, marginTop: -22, borderRadius: 28, backgroundColor: C.main, alignItems: 'center', justifyContent: 'center', shadowColor: C.main, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 6 }, elevation: 8 },
  dim: { flex: 1, backgroundColor: 'rgba(24,20,31,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, gap: 12 },
  grab: { alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: C.field },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sheetTitle: { fontSize: 20, fontWeight: '900', color: C.text },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 18, backgroundColor: C.bg },
  ic: { width: 48, height: 48, borderRadius: 14, backgroundColor: C.mainSoft, alignItems: 'center', justifyContent: 'center' },
  itemText: { fontSize: 17, fontWeight: '900', color: C.text },
  itemSub: { fontSize: 13, color: C.sub, marginTop: 2 },
});
