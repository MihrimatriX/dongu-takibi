import type { ReactNode } from 'react';
import { View } from 'react-native';
import { monthAt, monthTitle, SHORT_DAYS, type Month } from '../core/date';
import type { Day } from '../core/types';
import { Head, IconButton, TIGHT, Txt } from './base';
import { hidden } from './charts';

/** Ay başlığı, iki yanında oklar. */
export function MonthHead({ month, onPrev, onNext, end }: { month: Month; onPrev: () => void; onNext: () => void; end?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <IconButton name="sol" label="Önceki ay" fill onPress={onPrev} id="ay-geri" />
      <Head accessibilityLiveRegion="polite">{monthTitle(month)}</Head>
      <IconButton name="sag" label="Sonraki ay" fill onPress={onNext} disabled={end} id="ay-ileri" />
    </View>
  );
}
/** Pazartesiyle başlayan ay ızgarası; her günü `cell` çizer ve sütunun tamamını kaplar. Kenara taşması dar telefonda da günlere rahat dokunulsun diyedir. */
export function MonthGrid({ month, cell }: { month: Month; cell: (n: Day, d: number) => ReactNode }) {
  const slots = month.lead + month.days;
  const rows = Math.ceil(slots / 7);
  return (
    <View style={{ gap: 5, marginHorizontal: -6 }}>
      <View style={{ flexDirection: 'row' }} {...hidden}>
        {SHORT_DAYS.map((x) => <Txt key={x} size={14} mut center style={{ flex: 1 }} maxFontSizeMultiplier={TIGHT}>{x}</Txt>)}
      </View>
      {Array.from({ length: rows }, (_, r) => (
        <View key={r} style={{ flexDirection: 'row' }}>
          {Array.from({ length: 7 }, (_, c) => {
            const d = r * 7 + c - month.lead;
            return <View key={c} style={{ flex: 1 }}>{d >= 0 && d < month.days ? cell(month.first + d, d + 1) : null}</View>;
          })}
        </View>
      ))}
    </View>
  );
}
export { monthAt };
