import { useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { PIN_LENGTH } from '../core/lock';
import * as touch from '../platform/touch';
import { Icon, Tap, Txt } from './base';
import { useTheme } from './theme';

const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
/** Dört haneli şifre tuşları. Son hanede `onFull` çalışır ve alan boşalır. */
export function PinPad({ onFull, disabled, left }: { onFull: (pin: string) => Promise<void> | void; disabled?: boolean; left?: { title: string; icon?: 'parmak'; onPress: () => void } }) {
  const t = useTheme();
  const { height, width } = useWindowDimensions();
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const size = Math.min(72, Math.max(52, Math.floor(height / 11)), Math.floor((width - 80) / 3));
  const off = disabled || busy;
  const press = (n: number) => {
    if (off || pin.length >= PIN_LENGTH) return;
    touch.tap();
    const next = pin + n;
    setPin(next);
    if (next.length < PIN_LENGTH) return;
    setBusy(true);
    void Promise.resolve(onFull(next)).finally(() => { setPin(''); setBusy(false); });
  };
  const Key = ({ n }: { n: number }) => (
    <Tap label={String(n)} id={`tus-${n}`} disabled={off} onPress={() => press(n)} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', backgroundColor: t.card, borderWidth: 1, borderColor: t.line, opacity: disabled ? 0.45 : 1 }}>
      <Txt size={26} w={500} line={32} maxFontSizeMultiplier={1.2}>{n}</Txt>
    </Tap>
  );
  const side = { width: size, height: size, alignItems: 'center' } as const;
  return (
    <View style={{ alignItems: 'center', gap: 24 }}>
      <View style={{ flexDirection: 'row', gap: 16 }} accessible accessibilityLabel={`${PIN_LENGTH} hanenin ${pin.length} tanesi girildi`} accessibilityLiveRegion="polite">
        {Array.from({ length: PIN_LENGTH }, (_, i) => (
          <View key={i} style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: t.acc, backgroundColor: i < pin.length ? t.acc : undefined }} />
        ))}
      </View>
      <View style={{ width: size * 3 + 48, flexDirection: 'row', flexWrap: 'wrap', gap: 14, columnGap: 24 }}>
        {KEYS.map((n) => <Key key={n} n={n} />)}
        {left ? (
          <Tap label={left.title} id="tus-sol" onPress={left.onPress} style={side}>
            {left.icon ? <Icon name={left.icon} size={32} color={t.acc} /> : <Txt size={16} w={600} c={t.acc} maxFontSizeMultiplier={1.1}>{left.title}</Txt>}
          </Tap>
        ) : <View style={side} />}
        <Key n={0} />
        <Tap label="Sil" id="tus-sil" disabled={off || !pin} onPress={() => setPin(pin.slice(0, -1))} style={side}>
          <Txt size={16} w={600} c={pin ? t.acc : t.mut} maxFontSizeMultiplier={1.1}>Sil</Txt>
        </Tap>
      </View>
    </View>
  );
}
