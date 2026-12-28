import { View } from 'react-native';
import { parts, SHORT_DAYS, weekIndex } from '../core/date';
import type { Day } from '../core/types';
import { dayView, paint } from '../screens/Calendar';
import { openSheet, useStore } from '../store';
import { Tap, TIGHT, Txt } from './base';
import { useTheme } from './theme';

function StripDay({ n }: { n: Day }) {
  const t = useTheme();
  const v = dayView(useStore((s) => s.calc), n);
  const full = v.mark === 'dolu';
  return (
    <Tap onPress={() => openSheet({ kind: 'day', n })} label={v.text} id={`serit-${n}`} style={{ flex: 1, alignItems: 'center', gap: 5, paddingVertical: 4 }}>
      <Txt size={13} line={16} w={v.today ? 700 : 500} c={v.today ? t.acc : t.mut} maxFontSizeMultiplier={TIGHT}>{SHORT_DAYS[weekIndex(n)]}</Txt>
      <View style={{ borderRadius: 21, borderWidth: 2, borderColor: v.today ? t.ink : 'transparent', padding: 1.5 }}>
        <View style={[{ width: 34, height: 34, borderRadius: 17, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' }, paint(t, v.mark), !full && { backgroundColor: t.card }, v.mark === '' && { borderColor: t.card }]}>
          <Txt size={15} line={19} w={v.today || full ? 700 : 500} c={full ? t.on : t.ink} maxFontSizeMultiplier={1}>{parts(n).d}</Txt>
        </View>
      </View>
      <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: v.written ? t.acc : 'transparent' }} />
    </Tap>
  );
}
/** Bugünün iki yanındaki üçer gün; dokununca o günün kaydı açılır. */
export function WeekStrip() {
  const T = useStore((s) => s.today);
  return <View style={{ flexDirection: 'row', marginHorizontal: -6 }}>{[-3, -2, -1, 0, 1, 2, 3].map((k) => <StripDay key={T + k} n={T + k} />)}</View>;
}
