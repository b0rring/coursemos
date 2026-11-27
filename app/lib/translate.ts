import { useState } from 'react';
import { translateTexts } from './api';
import { useLang } from './lang';

const cache = new Map<string, string[]>(); // 같은 글을 같은 언어로 다시 번역하지 않는다

// 글 묶음을 번역해서 보여 주는 훅. toggle()로 번역과 원문을 오간다.
export function useTranslation(texts: string[]) {
  const lang = useLang();
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<{ lang: string; items: string[] } | null>(null);

  const toggle = async () => {
    setErr('');
    if (on) return setOn(false);
    const key = lang + '\u0000' + texts.join('\u0000');
    const hit = cache.get(key);
    if (hit) return setDone({ lang, items: hit }), setOn(true);
    setBusy(true);
    try {
      const items = await translateTexts(texts, lang);
      cache.set(key, items);
      setDone({ lang, items });
      setOn(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '번역하지 못했어요');
    }
    setBusy(false);
  };

  // 언어를 바꾸면 이전 번역은 버리고 원문으로 돌아간다
  const showing = on && done?.lang === lang;
  return { shown: showing ? done!.items : texts, translated: showing, busy, err, toggle, lang };
}
