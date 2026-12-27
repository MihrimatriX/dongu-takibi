import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { isMany, LIMIT } from '../core/lists';
import type { Day, ListName } from '../core/types';
import * as touch from '../platform/touch';
import { edit, useStore } from '../store';
import { Button, Notice, Options, Txt } from './base';
import { Input } from './Field';

/** Yazı alanı ve yanındaki "Ekle". `onAdd` hata metni döndürürse yazı yerinde kalır. */
export function AddRow({ placeholder, label, max = LIMIT.label, onAdd, id }: { placeholder: string; label: string; max?: number; onAdd: (x: string) => string | null; id: string }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const add = () => {
    const wrong = onAdd(text);
    setError(wrong ?? '');
    if (!wrong) setText('');
  };
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Input value={text} onChangeText={(x) => { setText(x); setError(''); }} placeholder={placeholder} accessibilityLabel={label} maxLength={max} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" style={{ flex: 1 }} testID={id} />
        <Button kind="soft" title="Ekle" onPress={add} id={`${id}-ekle`} />
      </View>
      {!!error && <Txt size={15} w={600} accessibilityLiveRegion="polite">{error}</Txt>}
    </View>
  );
}
/** Listeden çoklu seçim. Listeden kaldırılmış ama o gün işaretli olanlar da görünür. */
export function Chips({ n, list, title, placeholder }: { n: Day; list: ListName; title: string; placeholder: string }) {
  const f = isMany(list);
  const names = useStore((s) => s.data.plan[list]);
  const marked = useStore((s) => s.data.log[n]?.[f]);
  const all = [...names, ...(marked ?? []).filter((x) => !names.includes(x))];
  return (
    <View style={{ gap: 10 }}>
      <Txt w={600} accessibilityRole="header">{title}</Txt>
      {all.length ? (
        <Options id={`cip-${list}`} label={title} options={all.map((x) => [x, x] as const)} on={(x) => !!marked?.includes(x)} onPress={(x) => { touch.tap(); edit((d) => A.toggleMany(d, n, f, x)); }} />
      ) : <Notice>Liste boş, aşağıdan kendi seçeneğini ekleyebilirsin.</Notice>}
      <AddRow id={`yeni-${list}`} placeholder={placeholder} label={`${title} için kendin ekle`} onAdd={(x) => edit((d) => A.addName(d, list, x, n))} />
    </View>
  );
}
