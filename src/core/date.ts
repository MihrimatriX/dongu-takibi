import type { Day } from './types';

export const MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'] as const;
export const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'] as const;
/** Haftanın günleri, pazartesiden başlayarak. */
export const SHORT_DAYS = ['Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct', 'Pz'] as const;

/** Ay 0'dan başlar; taşan ay ve gün kendiliğinden doğru yere gider. */
export const dayOf = (y: number, m: number, d: number): Day => Math.round(Date.UTC(y, m, d) / 864e5);
export const today = (now = new Date()): Day => dayOf(now.getFullYear(), now.getMonth(), now.getDate());

export type Parts = { y: number; m: number; d: number; w: number };
export const parts = (n: Day): Parts => {
  const t = new Date(n * 864e5);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), w: t.getUTCDay() };
};
/** Pazartesi 0, pazar 6. */
export const weekIndex = (n: Day) => (parts(n).w + 6) % 7;

const two = (x: number) => String(x).padStart(2, '0');
export const iso = (n: Day) => {
  const p = parts(n);
  return `${String(p.y).padStart(4, '0')}-${two(p.m + 1)}-${two(p.d)}`;
};
/** Olmayan bir tarih (30 Şubat gibi) null döner. */
export const fromIso = (s: unknown): Day | null => {
  const m = typeof s === 'string' ? /^(\d{4})-(\d\d)-(\d\d)$/.exec(s) : null;
  if (!m) return null;
  const n = dayOf(+m[1]!, +m[2]! - 1, +m[3]!);
  return iso(n) === s ? n : null;
};

export const fmtDay = (n: Day) => {
  const p = parts(n);
  return `${p.d} ${MONTHS[p.m]}`;
};
export const fmtFull = (n: Day) => `${fmtDay(n)} ${parts(n).y}`;
export const fmtWeekday = (n: Day) => WEEKDAYS[parts(n).w]!;
export const fmtLong = (n: Day) => `${fmtDay(n)} ${fmtWeekday(n)}`;
export const fmtRange = (a: Day, b: Day) => {
  const p = parts(a);
  const q = parts(b);
  if (a === b) return fmtDay(a);
  return p.m === q.m && p.y === q.y ? `${p.d}–${q.d} ${MONTHS[p.m]}` : `${fmtDay(a)} – ${fmtDay(b)}`;
};
export const fmtTime = (minute: number) => `${two(Math.floor(minute / 60))}.${two(minute % 60)}`;

export type Month = { y: number; m: number; first: Day; days: number; lead: number };
/** `shift`: verilen günün ayından kaç ay sonrası. `lead`: ayın ilk gününden önceki boş kutular. */
export function monthAt(n: Day, shift = 0): Month {
  const p = parts(n);
  const first = dayOf(p.y, p.m + shift, 1);
  const q = parts(first);
  return { y: q.y, m: q.m, first, days: dayOf(q.y, q.m + 1, 1) - first, lead: weekIndex(first) };
}
export const monthTitle = (x: Pick<Month, 'y' | 'm'>) => `${MONTHS[x.m]} ${x.y}`;
/** Takvim gününü ve dakikayı telefonun kendi saatine çevirir. */
export const momentOf = (n: Day, minute: number) => {
  const p = parts(n);
  return new Date(p.y, p.m, p.d, Math.floor(minute / 60), minute % 60);
};
