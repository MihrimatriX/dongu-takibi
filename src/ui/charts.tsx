import type { ReactNode } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { MONTHS, parts as partsOf } from '../core/date';
import { FACE_OPACITY } from '../core/face';
import type { Day } from '../core/types';
import { Card, Face, Head, TIGHT, Txt } from './base';
import type { Hex } from './palette';
import { useTheme } from './theme';

export function ChartCard({ title, text, small, right, children }: { title: string; text?: string; small?: boolean; right?: ReactNode; children?: ReactNode }) {
  return (
    <Card pad>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Head>{title}</Head>
          {!!text && <Txt mut size={small ? 15 : 16}>{text}</Txt>}
        </View>
        {right}
      </View>
      {children}
    </Card>
  );
}
export type Stat = { value: string; title: string };
/** Yan yana sayı kutuları. Yazı büyütülünce ya da ekran darsa alta iner. */
export function Stats({ items, on }: { items: Stat[]; on?: 'card' }) {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {items.map((x) => (
        <View key={x.title} accessible accessibilityLabel={`${x.value}, ${x.title}`} style={{ flexGrow: 1, flexBasis: 0, minWidth: 88 * Math.max(1, Math.min(TIGHT, fontScale)), borderRadius: 16, backgroundColor: on ? t.card : t.fill, paddingHorizontal: 10, paddingVertical: 12, gap: 2 }}>
          <Txt size={20} line={25} w={700} c={t.acc} center maxFontSizeMultiplier={TIGHT} numberOfLines={1} adjustsFontSizeToFit>{x.value}</Txt>
          <Txt size={13} line={17} mut center maxFontSizeMultiplier={TIGHT}>{x.title}</Txt>
        </View>
      ))}
    </View>
  );
}
/** Takvim yaprağı gibi: üstte gün, altta ayın kısa adı. */
export function DateBadge({ n }: { n: Day }) {
  const t = useTheme();
  const p = partsOf(n);
  return (
    <View style={{ width: 54, minHeight: 54, paddingVertical: 6, borderRadius: 16, backgroundColor: t.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={20} line={23} w={700} c={t.acc} maxFontSizeMultiplier={TIGHT}>{p.d}</Txt>
      <Txt size={13} line={16} w={500} c={t.acc} maxFontSizeMultiplier={TIGHT}>{MONTHS[p.m]!.slice(0, 3)}</Txt>
    </View>
  );
}
/** Solda gün, sağda olacak şey. `date` varsa gün takvim yaprağı olarak çizilir. */
export type DayRow = { key: string; when: string; name: string; sub: string; date?: Day };
export function DayRows({ rows }: { rows: DayRow[] }) {
  const t = useTheme();
  return (
    <View>
      {rows.map((r, i) => (
        <View key={r.key} accessible accessibilityLabel={`${r.when}: ${r.name}. ${r.sub}`} style={{ flexDirection: 'row', alignItems: r.date === undefined ? 'flex-start' : 'center', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
          {r.date === undefined ? <Txt w={600} c={t.acc} style={{ width: 92 }}>{r.when}</Txt> : <DateBadge n={r.date} />}
          <View style={{ flex: 1 }}>
            <Txt w={600}>{r.name}</Txt>
            <Txt mut size={15}>{r.sub}</Txt>
          </View>
        </View>
      ))}
    </View>
  );
}
export const hidden = { importantForAccessibility: 'no-hide-descendants', accessibilityElementsHidden: true } as const;

export function Bar({ rate, soft }: { rate: number; soft?: boolean }) {
  const t = useTheme();
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: t.fill, overflow: 'hidden' }} {...hidden}>
      <View style={{ height: 8, borderRadius: 4, width: `${Math.max(0, Math.min(100, rate))}%`, backgroundColor: soft ? t.mid : t.acc }} />
    </View>
  );
}
export function BarRow({ label, value, rate }: { label: string; value: string; rate: number }) {
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel={`${label}: ${value}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Txt size={16} style={{ flex: 1, minWidth: 0 }}>{label}</Txt>
        <Txt size={16} mut>{value}</Txt>
      </View>
      <Bar rate={rate} />
    </View>
  );
}
/** Sıfırın iki yanına uzayan çubuk; eksi sola ve açık tonda. */
export function SideRow({ label, sub, value, share }: { label: string; sub: string; value: string; share: number }) {
  const t = useTheme();
  const w = `${Math.min(50, Math.abs(share) * 50)}%` as const;
  return (
    <View style={{ gap: 6 }} accessible accessibilityLabel={`${label}, ${sub}: ${value}`}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
        <Txt size={16} style={{ flex: 1 }}>{label} <Txt size={15} mut>{sub}</Txt></Txt>
        <Txt size={16} w={600}>{value}</Txt>
      </View>
      <View style={{ height: 10, justifyContent: 'center' }} {...hidden}>
        <View style={{ height: 8, borderRadius: 4, backgroundColor: t.fill }} />
        <View style={{ position: 'absolute', height: 8, borderRadius: 4, width: w, backgroundColor: share < 0 ? t.mid : t.acc, ...(share < 0 ? { right: '50%' } : { left: '50%' }) }} />
        <View style={{ position: 'absolute', left: '50%', marginLeft: -1, width: 2, height: 14, backgroundColor: t.ink }} />
      </View>
    </View>
  );
}
/** Yan yana, süreleri oranında genişleyen parçalar ve dolulukları; `soft` olan soluk çizilir. */
export function Parts({ parts, tall = 14 }: { parts: { size: number; done: number; soft?: boolean }[]; tall?: number }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 3 }} {...hidden}>
      {parts.map((p, i) => (
        <View key={i} style={{ flexGrow: p.size, flexBasis: 0, height: tall, borderRadius: 4, backgroundColor: t.fill, overflow: 'hidden' }}>
          <View style={{ height: tall, width: `${p.done * 100}%`, backgroundColor: p.soft ? t.mid : t.acc }} />
        </View>
      ))}
    </View>
  );
}
/** Adı ve tarih aralığı olan satırlar; içinde bulunulan kalın. */
export function RangeRows({ rows }: { rows: { name: string; range: string; now: boolean }[] }) {
  const t = useTheme();
  return (
    <View>
      {rows.map((r, i) => (
        <View key={r.name} accessible accessibilityState={{ selected: r.now }} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 10, borderTopWidth: i ? 1 : 0, borderTopColor: t.line }}>
          <Txt size={16} w={r.now ? 700 : 400} c={r.now ? t.acc : t.ink} style={{ flex: 1 }}>{r.name}</Txt>
          <Txt size={16} w={r.now ? 600 : 400} mut={!r.now}>{r.range}</Txt>
        </View>
      ))}
    </View>
  );
}
export const MoodScale = () => {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }} {...hidden}>
      <Txt size={14} mut>Çok kötü</Txt>
      {([1, 2, 3, 4, 5] as const).map((m) => <Face key={m} m={m} size={22} />)}
      <Txt size={14} mut>Çok iyi</Txt>
    </View>
  );
};
/** Rengin saydam hali; duygu tonları için. */
export const tone = (hex: Hex, m: number): Hex => `${hex}${Math.round(FACE_OPACITY[m as 1]! * 255).toString(16).padStart(2, '0')}` as Hex;
