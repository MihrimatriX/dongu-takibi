import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import * as A from '../core/actions';
import { LIMIT } from '../core/lists';
import type { Day } from '../core/types';
import { edit, getState } from '../store';
import { Group, Input } from './Field';

/** Günün notu; yazma durunca, pencere kapanınca ya da uygulamadan çıkılınca kaydedilir. */
export function NoteBox({ n, title }: { n: Day; title: string }) {
  const [text, setText] = useState(() => getState().data.log[n]?.n ?? '');
  const live = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const save = useRef(() => {
    clearTimeout(timer.current);
    const x = live.current;
    live.current = null;
    if (x !== null) edit((d) => A.setNote(d, n, x));
  }).current;
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') save(); });
    return () => { sub.remove(); save(); };
  }, [save]);
  const write = (x: string) => {
    setText(x);
    live.current = x;
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 600);
  };
  return (
    <Group title={title}>
      <Input value={text} onChangeText={write} onBlur={save} maxLength={LIMIT.note} multiline autoCorrect accessibilityLabel={title} textAlignVertical="top" style={{ minHeight: 84 }} testID="not" />
    </Group>
  );
}
