import { Alert, Platform } from 'react-native';

// "정말 지울까요?" 같은 확인 창. 웹에서는 브라우저 창을 쓴다.
export function ask(title: string, message: string, ok = '지우기'): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(typeof window !== 'undefined' && window.confirm(`${title}\n${message}`));
  return new Promise((res) =>
    Alert.alert(title, message, [
      { text: '취소', style: 'cancel', onPress: () => res(false) },
      { text: ok, style: 'destructive', onPress: () => res(true) },
    ], { onDismiss: () => res(false) }),
  );
}
