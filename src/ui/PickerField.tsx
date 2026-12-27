import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Platform, View } from 'react-native';
import { fmtFull, fmtTime, parts, today } from '../core/date';
import type { Day } from '../core/types';
import { Tap, Txt } from './base';
import { Group } from './Field';
import { useTheme } from './theme';

export type PickerProps =
  | { mode: 'date'; label: string; value: Day; onChange: (d: Day) => void; min: Day; max: Day }
  | { mode: 'time'; label: string; value: number; onChange: (minute: number) => void };

/* Öğle vakti: yaz saatine geçişte gün kaymasın. */
const dateOf = (n: Day) => {
  const { y, m, d } = parts(n);
  return new Date(y, m, d, 12);
};
const timeOf = (m: number) => new Date(2026, 0, 1, Math.floor(m / 60), m % 60);

/** Telefonun kendi tarih ve saat seçicisi. */
export function PickerField(p: PickerProps) {
  const t = useTheme();
  const picked = (d: Date) => (p.mode === 'date' ? p.onChange(Math.min(p.max, Math.max(p.min, today(d)))) : p.onChange(d.getHours() * 60 + d.getMinutes()));
  const common =
    p.mode === 'date'
      ? ({ mode: 'date', value: dateOf(p.value), minimumDate: dateOf(p.min), maximumDate: dateOf(p.max) } as const)
      : ({ mode: 'time', value: timeOf(p.value) } as const);
  if (Platform.OS === 'ios')
    return (
      <Group title={p.label}><View style={{ minHeight: 52, justifyContent: 'center', alignItems: 'flex-start' }}>
        <DateTimePicker
          {...common}
          display="compact"
          locale="tr-TR"
          accentColor={t.acc}
          themeVariant={t.dark ? 'dark' : 'light'}
          accessibilityLabel={p.label}
          onValueChange={(_, d) => picked(d)}
        />
      </View></Group>
    );
  const text = p.mode === 'date' ? fmtFull(p.value) : fmtTime(p.value);
  return (
    <Group title={p.label}><Tap
      label={`${p.label}: ${text}`}
      hint="Değiştirmek için dokun"
      onPress={() => DateTimePickerAndroid.open({ ...common, is24Hour: true, positiveButton: { label: 'Tamam', textColor: t.acc }, negativeButton: { label: 'Vazgeç', textColor: t.mut }, onValueChange: (_, d) => picked(d) })}
      style={{ minHeight: 52, borderRadius: 16, borderWidth: 1.5, borderColor: t.field, backgroundColor: t.card, paddingHorizontal: 16 }}
    >
      <Txt>{text}</Txt>
    </Tap></Group>
  );
}
