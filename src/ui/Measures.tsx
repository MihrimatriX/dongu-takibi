import { useState } from 'react';
import { View } from 'react-native';
import * as A from '../core/actions';
import { NUM_IDS, NUMS } from '../core/lists';
import { decimal, readNumber } from '../core/text';
import type { Day, Num } from '../core/types';
import * as touch from '../platform/touch';
import { edit, lost, useStore } from '../store';
import { FONT, Icon, line, Tap, TIGHT, Txt } from './base';
import { Input } from './Field';
import { useTheme } from './theme';
import { useSaveOnLeave } from './useSaveOnLeave';

/** Bir ölçü satırı: artı ve eksiyle ya da üstüne dokunup yazarak. */
function Row({ k, n, first }: { k: Num; n: Day; first: boolean }) {
  const t = useTheme();
  const x = NUMS[k];
  const value = useStore((s) => s.data.log[n]?.[k]);
  const [text, setText] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const [typing, setTyping] = useState(false);
  const save = () => {
    if (text === null) return true;
    const v = text.trim() ? readNumber(text) : null;
    const wrong = !!text.trim() && (v === null || v < x.min || v > x.max);
    setBad(wrong);
    if (wrong) return false;
    setText(null);
    if (v !== (value ?? null)) edit((d) => A.setNum(d, n, k, v));
    return true;
  };
  useSaveOnLeave(() => { if (!save()) lost(); });
  const step = (by: -1 | 1) => {
    setText(null);
    setBad(false);
    touch.tap();
    edit((d) => A.stepNum(d, n, k, by));
  };
  const on = value !== undefined;
  const side = (by: -1 | 1) => (
    <Tap onPress={() => step(by)} disabled={by < 0 && !on} id={`${by < 0 ? 'eksi' : 'arti'}-${k}`} label={`${x.title}, ${by < 0 ? 'azalt' : on ? 'artır' : 'ekle'}`} style={{ width: 48, height: 48, alignItems: 'center', borderRadius: 24, backgroundColor: on ? t.soft : t.fill, opacity: by < 0 && !on ? 0.4 : 1 }}>
      <Icon name={by < 0 ? 'eksi' : 'arti'} size={20} color={t.acc} />
    </Tap>
  );
  return (
    <View style={[{ paddingVertical: 8 }, line(t, first)]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Icon name={x.icon} size={22} color={on ? t.acc : t.mut} />
        <View style={{ flex: 1 }}>
          <Txt size={16} line={21} w={600} maxFontSizeMultiplier={TIGHT}>{x.title}</Txt>
          <Txt size={14} line={18} mut maxFontSizeMultiplier={TIGHT}>{x.unit}</Txt>
        </View>
        {side(-1)}
        <Input
          value={text ?? (on ? decimal(value, x.digits) : '')} onChangeText={(v) => { setText(v); setBad(false); }} onFocus={() => setTyping(true)} onBlur={() => { setTyping(false); save(); }} onSubmitEditing={save} keyboardType="decimal-pad" returnKeyType="done" maxLength={6} selectTextOnFocus
          placeholder="–" accessibilityLabel={`${x.title}, ${x.unit}`} testID={`olcu-${k}`} maxFontSizeMultiplier={TIGHT}
          style={{ minHeight: 48, width: 64, flex: 0, borderWidth: 0, backgroundColor: 'transparent', paddingHorizontal: 0, paddingVertical: 0, textAlign: 'center', fontSize: 21, fontFamily: FONT[700], color: t.acc }}
        />
        {side(1)}
      </View>
      {bad ? <Txt size={14} accessibilityLiveRegion="polite">{decimal(x.min)} ile {decimal(x.max)} arası yaz.</Txt> : typing && x.hint ? <Txt size={14} mut>{x.hint}</Txt> : null}
    </View>
  );
}
/** Uyku, su, kilo ve ısı; gizlenenler çıkmaz. */
export function Measures({ n }: { n: Day }) {
  const off = useStore((s) => s.data.plan.ayar.kapali);
  const list = NUM_IDS.filter((k) => !off.includes(k));
  if (!list.length) return null;
  return <View>{list.map((k, i) => <Row key={`${k}-${n}`} k={k} n={n} first={!i} />)}</View>;
}
export const hasMeasures = (off: string[]) => NUM_IDS.some((k) => !off.includes(k));
