import { PHASE_IDS, phasesOf, tracesOf, type Cycle, type PhaseId } from './cycle';
import { countNames } from './mood';
import { NUMS } from './lists';
import type { Data, Day, DayLog, Log, Num, Tracker } from './types';

export type Measure = 'p' | 'm' | 'e';
/** Kayıt yoksa undefined, varsa o gün zor muydu. */
const HARD_DAY: Record<Measure, (g: DayLog) => boolean | undefined> = {
  p: (g) => (g.p === undefined ? undefined : g.p > 0),
  m: (g) => (g.m === undefined ? undefined : g.m <= 2),
  e: (g) => (g.e === undefined ? undefined : g.e === 1),
};
export const MEASURES: readonly (readonly [Measure, string])[] = [['p', 'Ağrı'], ['m', 'Kötü ruh hali'], ['e', 'Düşük enerji']];

export type PhaseShare = Record<PhaseId, { hit: number; all: number }>;
export function shareByPhase(c: Cycle, log: Log, what: Measure): PhaseShare {
  const out = Object.fromEntries(PHASE_IDS.map((k) => [k, { hit: 0, all: 0 }])) as PhaseShare;
  for (const r of c.rounds) {
    if (r.out) continue;
    for (const s of phasesOf(r.start, r.start + r.len, r.bleed) ?? []) {
      for (let n = s.from; n <= s.to; n++) {
        const g = log[n];
        const v = g && HARD_DAY[what](g);
        if (v === undefined) continue;
        out[s.id].all++;
        if (v) out[s.id].hit++;
      }
    }
  }
  return out;
}
export const hasShares = (c: Cycle, log: Log) =>
  MEASURES.some(([k]) => Object.values(shareByPhase(c, log, k)).some((x) => x.all));

export type HeatRow = { what: Measure; title: string; cells: number[]; peaks: number[] };
/** Döngü gününe göre zor günler; hücre 0 ile 1 arası koyuluk. Hiç işaret yoksa null. */
export function heatOf(c: Cycle, d: Data): { days: number; rows: HeatRow[] } | null {
  if (!c.last) return null;
  const days = Math.min(35, Math.max(21, Math.round(c.avg ?? 28)));
  const rounds = c.rounds.filter((r) => !r.out).map((r) => ({ start: r.start, len: r.len }));
  if (!d.plan.geb && !c.waiting) rounds.push({ start: c.last.start, len: c.day });
  let any = false;
  const rows = MEASURES.map(([what, title]): HeatRow => {
    const cells = Array.from({ length: days }, () => ({ hit: 0, all: 0 }));
    for (const r of rounds) {
      for (let i = 0; i < Math.min(days, r.len); i++) {
        const g = d.log[r.start + i];
        const v = g && HARD_DAY[what](g);
        if (v === undefined) continue;
        cells[i]!.all++;
        if (v) {
          cells[i]!.hit++;
          any = true;
        }
      }
    }
    const peaks = cells.map((x, i) => ({ hit: x.hit, day: i + 1 })).filter((x) => x.hit >= 2)
      .sort((a, b) => b.hit - a.hit).slice(0, 3).map((x) => x.day).sort((a, b) => a - b);
    return { what, title, peaks, cells: cells.map((x) => (x.hit ? Math.min(1, 0.2 + (0.8 * x.hit) / Math.max(3, x.all)) : 0)) };
  });
  return any ? { days, rows } : null;
}

/** Bir evrede en çok yazılanlar. */
export function topInPhase(c: Cycle, log: Log, id: PhaseId) {
  const names: string[] = [];
  for (const r of c.rounds) {
    if (r.out) continue;
    const s = phasesOf(r.start, r.start + r.len, r.bleed)?.find((x) => x.id === id);
    if (s) for (let n = s.from; n <= s.to; n++) names.push(...tracesOf(log[n] ?? {}));
  }
  return countNames(names).slice(0, 3);
}

/** Diğerlerinden bir haftadan çok ayrılan döngü. */
export const oddness = (c: Cycle, len: number) => {
  const diff = c.median ? len - c.median : 0;
  return Math.abs(diff) > 7 ? diff : 0;
};

export type TrackerReport = {
  t: Tracker;
  days: { n: Day; v: number | undefined }[];
  count: number;
  avg: number;
  /** Önceki 30 günün ortalaması ya da sayısı; kayıt yoksa null. */
  before: number | null;
};
export const trackerReport = (log: Log, t: Tracker, T: Day) => reportOf(t, T, (n) => log[n]?.o?.[t.id]);
export const numReport = (log: Log, k: Num, T: Day) => reportOf({ id: k, ad: NUMS[k].title, tur: 'sayi', birim: NUMS[k].unit }, T, (n) => log[n]?.[k]);
function reportOf(t: Tracker, T: Day, at: (n: Day) => number | undefined): TrackerReport | null {
  const read = (a: Day, b: Day) => Array.from({ length: b - a + 1 }, (_, i) => ({ n: a + i, v: at(a + i) }));
  const values = (l: { v: number | undefined }[]) => l.flatMap((x) => (x.v === undefined ? [] : [x.v]));
  const mean = (l: number[]) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
  const days = read(T - 29, T);
  const now = values(days);
  const old = values(read(T - 59, T - 30));
  if (!now.length) return null;
  return { t, days, count: now.length, avg: mean(now), before: old.length ? (t.tur === 'var' ? old.length : mean(old)) : null };
}
