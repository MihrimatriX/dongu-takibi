import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { isMany, LIMIT, SYMPTOM_GROUPS } from '../core/lists';
import type { Day, ListName } from '../core/types';
import * as touch from '../platform/touch';
import { edit, useStore } from '../store';
import { Button, Icon, Notice, Options, Txt } from './base';
import { Input } from './Field';
import { useTheme } from './theme';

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
/** Belirtiler, öbek öbek; kişinin ekledikleri kendi başlığında. */
export function SymptomChips({ n, list }: { n: Day; list: 'bel' | 'belG' }) {
  const t = useTheme();
  const names = useStore((s) => s.data.plan[list]);
  const marked = useStore((s) => s.data.log[n]?.x);
  const all = [...names, ...(marked ?? []).filter((x) => !names.includes(x))];
  const known = new Set(SYMPTOM_GROUPS.flatMap((g) => g.names));
  const groups = [...SYMPTOM_GROUPS.map((g) => ({ ...g, names: g.names.filter((x) => all.includes(x)) })), { title: 'Kendi eklediklerin', icon: 'kalem' as const, names: all.filter((x) => !known.has(x)) }].filter((g) => g.names.length);
  return (
    <View style={{ gap: 16 }}>
      <Txt w={600} size={19} accessibilityRole="header">Belirtiler</Txt>
      {groups.map((g) => (
        <View key={g.title} style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name={g.icon} size={20} color={t.acc} />
            <Txt w={600} size={16}>{g.title}</Txt>
          </View>
          <Options id={`cip-${list}`} label={g.title} options={g.names.map((x) => [x, x] as const)} on={(x) => !!marked?.includes(x)} onPress={(x) => { touch.tap(); edit((d) => A.toggleMany(d, n, 'x', x)); }} />
        </View>
      ))}
      <AddRow id={`yeni-${list}`} placeholder="Kendi belirtin" label="Belirtiler için kendin ekle" onAdd={(x) => edit((d) => A.addName(d, list, x, n))} />
    </View>
  );
}
