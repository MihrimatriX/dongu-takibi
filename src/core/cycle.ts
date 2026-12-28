import { fmtRange } from './date';
import type { IconName } from './icons';
import { HARD, USUAL_MAX, USUAL_MIN } from './lists';
import { spans } from './pregnancy';
import type { Data, Day, DayLog, Log, Plan } from './types';

export type Period = { start: Day; end: Day; days: number };
/** `out`: ortalamaya katılmıyor. `odd`: uzunluğu olağan dışı, kişi katmadıkça dışarıda kalır. */
export type Round = { start: Day; len: number; bleed: number; out: boolean; odd?: 'kisa' | 'uzun' };
/** Bir regl ile sonraki arasındaki hesaplar ve bugünün durumu. */
export type Cycle = {
  T: Day;
  periods: Period[];
  /** Tamamlanan döngüler ve ortalamaya giren son on iki tanesi. */
  rounds: Round[];
  used: Round[];
  last: Period | null;
  avg: number | null;
  min: number;
  max: number;
  sd: number;
  median: number;
  /** Ortalama regl süresi. */
  bleed: number;
  /** Bugün döngünün kaçıncı günü. */
  day: number;
  bleeding: boolean;
  /** Hamilelik takvimi kapandı, ilk regl bekleniyor. */
  waiting: boolean;
  next: Forecast | null;
};
export type Forecast = {
  /** Beklenen döngü uzunluğu, iki yana oynama payı. */
  len: number;
  margin: number;
  /** Üç döngü dolmadı: bir iki döngüye, söylenen uzunluğa ya da varsayıma dayanıyor. */
  rough: boolean;
  /** Ne geçmiş ne söylenen uzunluk var; 28 gün varsayıldı. */
  guess: boolean;
  day: Day;
  from: Day;
  to: Day;
  left: number;
  /** Önümüzdeki üç reglin beklenen ilk günleri. Beklenen regl geciktiyse boştur; sonrası ancak o başlayınca bilinir. */
  starts: Day[];
};

/** Hiçbir bilgi yokken varsayılan döngü ve payı. */
export const ASSUMED = 28;
const ASSUMED_MARGIN = 5;
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

/** Bu kadar gün içinde yeniden başlayan kanama yeni bir regl değil, aynı reglin devamıdır. */
const SAME = 10;
/** Kanama günlerinden regller. Leke sayılmaz; hamilelik takvimi içinde başlayan kanama da sayılmaz. */
export function periodsOf(log: Log, skip: [Day, Day][] = []): Period[] {
  const out: Period[] = [];
  const days = Object.keys(log).map(Number)
    .filter((n) => bled(log[n]))
    .sort((a, b) => a - b);
  for (const n of days) {
    const s = out.at(-1);
    if (s && (n - s.end <= 2 || n - s.start < SAME)) {
      s.end = n;
      s.days = n - s.start + 1;
    } else out.push({ start: n, end: n, days: 1 });
  }
  return out.filter((p) => !skip.some(([a, b]) => p.start >= a + 14 && p.start <= b));
}
/** Çok kısa, çok uzun ya da öbürlerinin iki katına yakın: arada yazılmamış bir regl olabilir. */
function markOdd(rounds: Round[], plan: Plan) {
  const usual = rounds.map((r) => r.len).filter((x) => x >= USUAL_MIN && x <= USUAL_MAX).sort((a, b) => a - b);
  const middle = usual[usual.length >> 1] ?? 0;
  for (const r of rounds) {
    if (r.len < USUAL_MIN) r.odd = 'kisa';
    else if (r.len > USUAL_MAX || (usual.length > 3 && r.len > 45 && r.len >= middle * 1.75)) r.odd = 'uzun';
    if (r.odd && !plan.dahil.includes(r.start)) r.out = true;
  }
}
export const bled = (g: DayLog | undefined) => typeof g?.f === 'number' && g.f > 0;

export function cycleOf({ log, plan }: Data, T: Day): Cycle {
  const skip = spans(plan);
  const periods = periodsOf(log, skip).filter((p) => p.start <= T);
  const rounds: Round[] = [];
  for (let i = 0; i < periods.length - 1; i++) {
    const a = periods[i]!;
    const b = periods[i + 1]!;
    if (skip.some(([x, y]) => b.start > x + 14 && a.start <= y)) continue;
    rounds.push({ start: a.start, len: b.start - a.start, bleed: a.days, out: plan.haric.includes(a.start) });
  }
  markOdd(rounds, plan);
  const used = rounds.filter((c) => !c.out).slice(-12);
  const lens = used.map((c) => c.len);
  const avg = lens.length ? mean(lens) : null;
  const sorted = [...lens].sort((a, b) => a - b);
  const last = periods.at(-1) ?? null;
  const bleeds = rounds.map((c) => c.bleed);
  if (last && T > last.end + 1) bleeds.push(last.days);

  const c: Cycle = {
    T, periods, rounds, used, last, avg,
    min: sorted[0] ?? 0, max: sorted.at(-1) ?? 0, median: sorted[sorted.length >> 1] ?? 0,
    sd: avg === null ? 0 : Math.sqrt(mean(lens.map((x) => (x - avg) ** 2))),
    bleed: bleeds.length ? mean(bleeds) : 5,
    day: last ? T - last.start + 1 : 0,
    bleeding: !!last && (last.end === T || (last.end === T - 1 && log[T]?.f === undefined)),
    waiting: !!last && !plan.geb && skip.some(([, b]) => last.start <= b),
    next: null,
  };
  if (!last || plan.geb || c.waiting) return c;
  if (avg !== null && lens.length >= 3) {
    c.next = forecast(last.start, Math.round(avg), Math.max(1, Math.ceil(c.sd - 0.25)), T, (i) => Math.round(avg * i));
  } else if (plan.tipik) c.next = { ...forecast(last.start, plan.tipik, 3, T, (i) => plan.tipik * i), rough: true };
  else if (avg !== null) c.next = { ...forecast(last.start, Math.round(avg), 4, T, (i) => Math.round(avg * i)), rough: true };
  /* Bütün döngüler olağan dışıysa varsayım da yanıltır. */
  else if (!rounds.length) c.next = { ...forecast(last.start, ASSUMED, ASSUMED_MARGIN, T, (i) => ASSUMED * i), rough: true, guess: true };
  return c;
}
function forecast(start: Day, len: number, margin: number, T: Day, at: (i: number) => number): Forecast {
  const day = start + len;
  const to = day + margin;
  return { len, margin, rough: false, guess: false, day, from: day - margin, to, left: day - T, starts: T > to ? [] : [1, 2, 3].map((i) => start + at(i)) };
}

/** Takvim için: 2 büyük olasılıkla regl, 1 erken ya da geç olabilir. */
export function expected(c: Cycle): Map<Day, 1 | 2> {
  const out = new Map<Day, 1 | 2>();
  if (!c.next) return out;
  const k = Math.max(1, Math.round(c.bleed));
  for (const s of c.next.starts) {
    for (let n = s - c.next.margin; n < s + k + c.next.margin; n++) {
      if (n <= c.T) continue;
      if (n >= s && n < s + k) out.set(n, 2);
      else if (!out.has(n)) out.set(n, 1);
    }
  }
  return out;
}

export type PhaseId = 'regl' | 'folik' | 'yum' | 'luteal';
/** `often`: bu evrede sık anlatılanlar; kişinin kendi kaydı değildir. */
export const PHASES: Record<PhaseId, { name: string; when: string; text: string; often: string; icon: IconName }> = {
  regl: { name: 'Regl evresi', when: 'regl günleri', icon: 'damla', text: 'Rahim iç zarı dökülüyor. Östrojen ve progesteron düşük düzeyde.', often: 'Kramp, bel ağrısı ve yorgunluk sık görülür. Ağrı günlük işlerini engelliyorsa bir sağlık uzmanına danış.' },
  folik: { name: 'Foliküler evre', when: 'regl sonrası', icon: 'filiz', text: 'Östrojen yükseliyor, yumurtalık yeni bir yumurta hazırlıyor.', often: 'Bazı kişiler bu günlerde kendini daha enerjik hisseder.' },
  yum: { name: 'Yumurtlama evresi', when: 'döngünün ortası', icon: 'gunes', text: 'Yumurta bu günlerde salınıyor olabilir. Kesin gün takvimden bilinemez.', often: 'Akıntı daha saydam ve kaygan olabilir. Bazı kişiler karnının bir yanında kısa süren hafif bir ağrı hisseder.' },
  luteal: { name: 'Luteal evre', when: 'regl öncesi', icon: 'hilal', text: 'Yumurtlama sonrası dönem. Progesteron yükseliyor, regl yaklaşırken iki hormon da düşüyor.', often: 'Göğüslerde hassasiyet, şişkinlik, uykuda ve ruh halinde değişme görülebilir. Genelde regl başlayınca geçer.' },
};
export const PHASE_IDS = Object.keys(PHASES) as PhaseId[];
export type PhaseSpan = { id: PhaseId; from: Day; to: Day };
/** Yumurtlama sonraki reglden 14 gün önce varsayılır. Kısa döngüde evreler sığmazsa null. */
export function phasesOf(start: Day, next: Day, bleed: number): PhaseSpan[] | null {
  const ov = next - 14;
  const r = start + Math.max(1, Math.round(bleed));
  if (ov - 1 <= r) return null;
  return [
    { id: 'regl', from: start, to: r - 1 }, { id: 'folik', from: r, to: ov - 2 },
    { id: 'yum', from: ov - 1, to: ov + 1 }, { id: 'luteal', from: ov + 2, to: next - 1 },
  ];
}
export type PhaseNow = { spans: PhaseSpan[]; i: number; id: PhaseId };
export function phaseNow(c: Cycle, plan: Plan): PhaseNow | null {
  if (!c.next || !c.last || c.T > c.next.to || plan.ayar.hormon) return null;
  const s = phasesOf(c.last.start, c.next.day, c.bleed);
  if (!s) return null;
  let i = c.bleeding ? 0 : s.findIndex((e) => c.T >= e.from && c.T <= e.to);
  if (i < 0) i = 3;
  if (i === 0 && !c.bleeding) i = 1;
  return { spans: s, i, id: s[i]!.id };
}

export type Fertile = { days: Map<Day, 1 | 2>; ranges: [Day, Day][] };
/** Yumurtlama günü (2) ve önceki 5 gün; iki yandan değişkenlik kadar genişler. */
export function fertileOf(c: Cycle, plan: Plan): Fertile {
  const days = new Map<Day, 1 | 2>();
  const ranges: [Day, Day][] = [];
  if (!plan.ayar.dogurgan || plan.ayar.hormon || plan.geb) return { days, ranges };
  const add = (ov: Day, margin: number) => {
    ranges.push([ov - 5 - margin, ov + margin]);
    for (let n = ov - 5 - margin; n <= ov + margin; n++) days.set(n, n === ov ? 2 : 1);
  };
  for (const r of c.rounds) if (!r.out) add(r.start + r.len - 14, 1);
  if (c.next && !c.next.guess) for (const s of [c.next.day, ...c.next.starts.slice(1)]) add(s - 14, c.next.margin);
  return { days, ranges };
}

/** Bir günün "iz"leri: belirtiler, belirgin ağrı, zorlayıcı duygular, düşük enerji. */
export const tracesOf = (g: DayLog): string[] => [
  ...(g.x ?? []),
  ...((g.p ?? 0) >= 2 ? ['Ağrı'] : []),
  ...(g.d ?? []).flatMap((x) => HARD[x] ?? []),
  ...(g.e === 1 ? ['Düşük enerji'] : []),
];
export type Pattern = { name: string; offset: number; seen: number; of: number; n: Day };
const BEFORE = 7;
const AFTER = 2;
/** Regl başlangıcına göre hep aynı günlerde tekrar edenler: en az 3 döngüde ve döngülerin yarısından çoğunda. */
export function patternsOf(c: Cycle, log: Log): Pattern[] {
  if (!c.next || c.next.rough) return [];
  const filled = (g?: DayLog) => !!g && (g.p !== undefined || !!g.m || !!g.e || !!g.x);
  const rounds = c.rounds.filter((r) => {
    if (r.out) return false;
    for (let o = -BEFORE; o <= AFTER; o++) if (filled(log[r.start + r.len + o])) return true;
    return false;
  }).slice(-8);
  if (rounds.length < 3) return [];
  const seen = new Map<string, Map<number, Set<number>>>();
  rounds.forEach((r, i) => {
    for (let o = -BEFORE; o <= AFTER; o++) {
      const g = log[r.start + r.len + o];
      if (!g) continue;
      for (const x of tracesOf(g)) {
        const at = seen.get(x) ?? new Map<number, Set<number>>();
        seen.set(x, at.set(o, (at.get(o) ?? new Set()).add(i)));
      }
    }
  });
  const out: Pattern[] = [];
  for (const [name, at] of seen) {
    let best: { o: number; n: number; score: number } | null = null;
    for (let o = -BEFORE; o <= AFTER; o++) {
      const here = at.get(o);
      if (!here) continue;
      const n = new Set([...(at.get(o - 1) ?? []), ...here, ...(at.get(o + 1) ?? [])]).size;
      const score = n * 10 + here.size;
      if (!best || score > best.score) best = { o, n, score };
    }
    if (best && best.n >= 3 && best.n / rounds.length > 0.5) {
      out.push({ name, offset: best.o, seen: best.n, of: rounds.length, n: c.next.day + best.o });
    }
  }
  return out;
}
export type Coming = { n: Day; offset: number; names: string[] };
/** Önümüzdeki on günde beklenenler, en çok üç gün. */
export function comingUp(patterns: Pattern[], T: Day): Coming[] {
  const days = new Map<Day, Coming>();
  for (const p of patterns) {
    if (p.n < T || p.n > T + 10) continue;
    const d = days.get(p.n) ?? { n: p.n, offset: p.offset, names: [] };
    d.names.push(p.name);
    days.set(p.n, d);
  }
  return [...days.values()].sort((a, b) => a.n - b.n).slice(0, 3);
}
export const offsetText = (o: number) => (o < 0 ? `Regl başlamadan ${-o} gün önce` : o ? `Reglin ${o + 1}. günü` : 'Reglin ilk günü');

/** Halkanın ortasındaki büyük yazı, altındaki söz ve açıklama. */
export type Summary = { big: string; words: boolean; unit: string; note: string };
/** Beklenen aralığın bu kadar gün ötesinde artık gecikme değil, eksik kayıt düşünülür. */
const FORGOTTEN = 60;
export function summaryOf(c: Cycle): Summary {
  const x = c.next;
  const range = x ? fmtRange(x.from, x.to) : '';
  if (c.waiting) return { big: 'Bekliyor', words: true, unit: '', note: 'Regl başlayınca kaydet, takip oradan sürer.' };
  if (c.bleeding) return { big: `${c.day}.`, words: false, unit: 'regl günü', note: x ? `Sonraki regl: ${range}` : '' };
  if (!x) return { big: `${c.day}.`, words: false, unit: 'döngü günü', note: 'Döngülerin çok farklı uzunlukta, tahmin çıkmıyor.' };
  if (c.T > x.to + FORGOTTEN) return { big: 'Ara verildi', words: true, unit: '', note: 'Uzun süredir regl kaydı yok. Kaçırdıklarını Takvim’den ekleyebilirsin.' };
  if (c.T > x.to) return { big: String(c.T - x.to), words: false, unit: 'gün geçti', note: `Beklenen aralık: ${range}` };
  if (c.T >= x.from) return { big: 'Bugünlerde', words: true, unit: 'başlayabilir', note: `Beklenen aralık: ${range}` };
  return { big: String(x.left), words: false, unit: 'gün kaldı', note: `Beklenen aralık: ${range}` };
}
