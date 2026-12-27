import { dayOf, parts, MONTHS } from './date';
import { PHASE_IDS, phasesOf, type Cycle, type PhaseId } from './cycle';
import type { Data, Day, DayLog, Log, Mood } from './types';

export type MoodDay = { n: Day; m: Mood; g: DayLog };
export function moodsIn(log: Log, from: Day, to: Day): MoodDay[] {
  const out: MoodDay[] = [];
  for (let n = from; n <= to; n++) {
    const g = log[n];
    if (g?.m) out.push({ n, m: g.m, g });
  }
  return out;
}
export const avgMood = (l: MoodDay[]) => l.reduce((a, x) => a + x.m, 0) / l.length;

/**
 * İki haftadan uzun süren düşük ruh hali: son 14 günde en az 8 kayıt, dörtte üçü düşük
 * ve dönemin başında da düşük bir kayıt var.
 */
export function longLow(log: Log, T: Day): boolean {
  const l = moodsIn(log, T - 14, T);
  const low = l.filter((x) => x.m <= 2);
  return l.length >= 8 && low.length / l.length >= 0.75 && low.some((x) => x.n <= T - 12);
}
/** Grafiklerin açılması için gereken kayıt. */
export const ENOUGH = 5;

export type MoodCurve = {
  days: MoodDay[];
  avg: number;
  /** Önceki 30 günle fark; orada yeterli kayıt yoksa null. */
  diff: number | null;
  /** Yedi günlük ortalama; gün → değer. */
  line: { n: Day; v: number }[];
};
export function moodCurve(log: Log, T: Day): MoodCurve | null {
  const days = moodsIn(log, T - 29, T);
  if (days.length < ENOUGH) return null;
  const before = moodsIn(log, T - 59, T - 30);
  const line: MoodCurve['line'] = [];
  for (let n = T - 29; n <= T; n++) {
    const w = moodsIn(log, n - 6, n);
    if (w.length >= 3) line.push({ n, v: avgMood(w) });
  }
  const avg = avgMood(days);
  return { days, avg, diff: before.length >= ENOUGH ? avg - avgMood(before) : null, line };
}

/** Evre başına ortalama ruh hali; en az iki evrede üçer kayıt yoksa null. */
export function moodByPhase(d: Data, c: Cycle): Record<PhaseId, MoodDay[]> | null {
  if (d.plan.ayar.hormon || d.plan.geb || !c.used.length) return null;
  const out: Record<PhaseId, MoodDay[]> = { regl: [], folik: [], yum: [], luteal: [] };
  for (const r of c.rounds) {
    if (r.out) continue;
    for (const s of phasesOf(r.start, r.start + r.len, r.bleed) ?? []) out[s.id].push(...moodsIn(d.log, s.from, s.to));
  }
  return PHASE_IDS.filter((k) => out[k].length >= 3).length >= 2 ? out : null;
}

export type Effect = { name: string; diff: number; days: number };
/** Bir etkenin işaretlendiği günlerle öteki günlerin farkı, son 90 gün. En çok altı satır. */
export function effectsOf(log: Log, T: Day): Effect[] {
  const l = moodsIn(log, T - 89, T).filter((x) => x.g.k?.length);
  const out: Effect[] = [];
  for (const name of new Set(l.flatMap((x) => x.g.k!))) {
    const on = l.filter((x) => x.g.k!.includes(name));
    const off = l.filter((x) => !x.g.k!.includes(name));
    if (on.length >= 4 && off.length >= 4) out.push({ name, diff: avgMood(on) - avgMood(off), days: on.length });
  }
  out.sort((a, b) => b.diff - a.diff);
  return out.length > 6 ? [...out.slice(0, 3), ...out.slice(-3)] : out;
}
export const countNames = (names: string[]): [string, number][] => {
  const m = new Map<string, number>();
  for (const x of names) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
};
export const topFeelings = (log: Log, T: Day) => countNames(moodsIn(log, T - 29, T).flatMap((x) => x.g.d ?? [])).slice(0, 5);

export type YearRow = { title: string; days: { n: Day; m: Mood | 0 }[] };
/** Son on iki ay, her ay bir satır; bugünden sonrası yok. */
export function moodYear(log: Log, T: Day): YearRow[] {
  const p = parts(T);
  return Array.from({ length: 12 }, (_, i) => {
    const first = dayOf(p.y, p.m - 11 + i, 1);
    const end = Math.min(T + 1, dayOf(p.y, p.m - 10 + i, 1));
    return {
      title: MONTHS[parts(first).m]!.slice(0, 3),
      days: Array.from({ length: end - first }, (_, k) => ({ n: first + k, m: log[first + k]?.m ?? 0 })),
    };
  });
}
