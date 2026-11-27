import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { C } from '../lib/theme';

// 돋보기 아이콘이 있는 검색란. 글이 있으면 지우기 버튼이 나온다.
export default function SearchBar({ value, onChange, placeholder, style, autoFocus }: { value: string; onChange: (v: string) => void; placeholder: string; style?: object; autoFocus?: boolean }) {
  return (
    <View style={[s.box, style]}>
      <Ionicons name="search" size={22} color={C.sub} />
      <TextInput style={s.input} placeholder={placeholder} placeholderTextColor={C.sub} value={value} onChangeText={onChange} returnKeyType="search" autoFocus={autoFocus} />
      {!!value && (
        <Pressable onPress={() => onChange('')} hitSlop={10} accessibilityRole="button" accessibilityLabel="검색어 지우기">
          <Ionicons name="close-circle" size={20} color={C.sub} />
        </Pressable>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  box: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: C.line, backgroundColor: C.card, paddingHorizontal: 14 },
  input: { flex: 1, fontSize: 16, color: C.text, paddingVertical: 8 },
});
