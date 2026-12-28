import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { fmtTime } from '../core/date';
import { decimal, readNumber } from '../core/text';
import type { Day, Tracker } from '../core/types';
import * as touch from '../platform/touch';
import { edit, lost, useStore } from '../store';
import { Badge, Pill, Txt } from './base';
import { Input } from './Field';
import { useTheme } from './theme';
import { useSaveOnLeave } from './useSaveOnLeave';

const show = (v: number | undefined) => (v === undefined ? '' : decimal(v, 2));
function NumberBox({ t: k, n }: { t: Tracker; n: Day }) {
  const value = useStore((s) => s.data.log[n]?.o?.[k.id]);
  const [text, setText] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const save = () => {
    if (text === null) return true;
    const v = text.trim() ? readNumber(text) : null;
    setBad(!!text.trim() && v === null);
    if (text.trim() && v === null) return false;
    setText(null);
    if (v !== (value ?? null)) edit((d) => A.setTracked(d, n, k.id, v));
    return true;
  };
  useSaveOnLeave(() => { if (!save()) lost(); });
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Txt style={{ flex: 1 }} w={500}>{k.ad}</Txt>
        <Input
          value={text ?? show(value)} onChangeText={(x) => { setText(x); setBad(false); }} onBlur={save} onSubmitEditing={save} keyboardType="decimal-pad" returnKeyType="done"
          maxLength={8} placeholder="yaz" accessibilityLabel={`${k.ad}${k.birim ? `, ${k.birim}` : ''}`} testID={`takip-${k.id}`} style={{ width: 92, minHeight: 48, textAlign: 'right' }}
        />
        {!!k.birim && <Txt mut style={{ minWidth: 34 }}>{k.birim}</Txt>}
      </View>
      {bad && <Txt size={15} accessibilityLiveRegion="polite">Yalnız sayı yazabilirsin, örneğin 7,5.</Txt>}
    </View>
  );
}
/** Kişinin kendi takiplerinin o günkü değerleri. */
export function TrackerRows({ n }: { n: Day }) {
  const list = useStore((s) => s.data.plan.takip);
  const o = useStore((s) => s.data.log[n]?.o);
  return (
    <>
      {list.map((k) => (k.tur === 'sayi' ? <NumberBox key={`${k.id}-${n}`} t={k} n={n} /> : (
        <View key={k.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt style={{ flex: 1 }} w={500}>{k.ad}</Txt>
          <Pill title={o?.[k.id] ? 'Oldu' : 'İşaretle'} on={!!o?.[k.id]} label={`${k.ad}: ${o?.[k.id] ? 'işaretli' : 'işaretli değil'}`} id={`takip-${k.id}`} onPress={() => { touch.tap(); edit((d) => A.setTracked(d, n, k.id, o?.[k.id] ? null : 1)); }} />
        </View>
      )))}
    </>
  );
}
/** İlaç ve vitaminler: o gün alındı mı. */
export function MedRows({ n }: { n: Day }) {
  const t = useTheme();
  const list = useStore((s) => s.data.plan.ilac);
  const taken = useStore((s) => s.data.log[n]?.t);
  return (
    <>
      {[...list].sort((a, b) => a.saat - b.saat).map((m, i) => {
        const on = !!taken?.includes(m.id);
        return (
          <View key={m.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
            <Badge name="hap" />
            <View style={{ flex: 1 }}>
              <Txt w={500}>{m.ad}</Txt>
              <Txt mut size={15}>Saat {fmtTime(m.saat)}</Txt>
            </View>
            <Pill title={on ? 'Alındı' : 'Aldım'} on={on} label={`${m.ad}: ${on ? 'alındı' : 'alınmadı'}`} id={`ilac-${m.id}`} onPress={() => { touch.tap(); edit((d) => A.toggleTaken(d, n, m.id)); }} />
          </View>
        );
      })}
    </>
  );
}

