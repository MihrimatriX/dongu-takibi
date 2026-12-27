import type { Calc } from './calc';
import { bled } from './cycle';
import { fmtTime, monthAt, monthTitle, SHORT_DAYS, parts, weekIndex } from './date';
import { dayIn, TERM } from './pregnancy';
import type { Day, Mood } from './types';

/*
 * Widget'larda ne görüneceği. "Konuyu yazma" açıkken yalnız sayı ve günler görünür;
 * ana ekrana bakan biri neyin sayıldığını yazıdan anlayamaz.
 */
export type DayMark = 'regl' | 'olur' | 'belki' | 'randevu' | '';
export type WidgetDay = { n: Day; d: number; name: string; mark: DayMark; today: boolean };

function markOf(c: Calc, n: Day): DayMark {
  const g = c.data.plan.geb;
  if (g) return g.ran.some((r) => r.n === n) ? 'randevu' : '';
  if (n <= c.T && bled(c.data.log[n])) return 'regl';
  const x = c.expected().get(n);
  return x === 2 ? 'olur' : x ? 'belki' : '';
}
const dayAt = (c: Calc, n: Day): WidgetDay => ({ n, d: parts(n).d, name: SHORT_DAYS[weekIndex(n)]!, mark: markOf(c, n), today: n === c.T });

export type RingText = { big: string; small: string; words: boolean };
export function widgetRing(c: Calc): RingText {
  const { plan } = c.data;
  const hidden = plan.ayar.wgizli;
  if (plan.geb) {
    const day = dayIn(plan.geb, c.T);
    if (hidden) return { big: String(Math.abs(TERM - day)), small: 'gün', words: false };
    return { big: String(Math.floor(day / 7)), small: day % 7 ? `hafta ${day % 7} gün` : 'hafta', words: false };
  }
  if (!c.cycle.last) return { big: '–', small: '', words: false };
  const s = c.summary;
  if (c.cycle.waiting) return { big: 'Bekliyor', small: '', words: true };
  if (s.words) return { big: s.unit ? (hidden ? 'Yakın' : 'Yakında') : 'Ara', small: '', words: true };
  if (hidden) return { big: s.big, small: 'gün', words: false };
  return { big: s.big, small: s.unit === 'gün kaldı' ? 'regle kalan' : s.unit, words: false };
}
export function widgetWeek(c: Calc) {
  return {
    title: c.data.plan.ayar.wgizli ? '' : c.data.plan.geb ? 'Randevular, önümüzdeki 7 gün' : 'Regl, önümüzdeki 7 gün',
    days: Array.from({ length: 7 }, (_, i) => dayAt(c, c.T + i)),
  };
}
export function widgetMonth(c: Calc) {
  const m = monthAt(c.T);
  const cells: (WidgetDay | null)[] = [
    ...Array.from({ length: m.lead }, () => null),
    ...Array.from({ length: m.days }, (_, i) => dayAt(c, m.first + i)),
  ];
  while (cells.length % 7) cells.push(null);
  return { title: monthTitle(m), weeks: Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7)) };
}
export type WidgetMed = { id: string; ad: string; saat: string; taken: boolean };
export function widgetMeds(c: Calc): { hidden: boolean; list: WidgetMed[]; left: number } {
  const { ilac, ayar } = c.data.plan;
  const list = ilac.map((m) => ({ id: m.id, ad: ayar.wgizli ? 'Hatırlatma' : m.ad, saat: fmtTime(m.saat), taken: !!c.data.log[c.T]?.t?.includes(m.id) }));
  return { hidden: ayar.wgizli, list, left: list.filter((m) => !m.taken).length };
}
export const widgetMood = (c: Calc): { m: Mood | 0; title: string } => ({ m: c.data.log[c.T]?.m ?? 0, title: 'Bugün nasılsın?' });
