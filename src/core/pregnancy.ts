import { fmtDay, fmtRange, parts } from './date';
import type { Data, Day, DayLog, PastPregnancy, Plan, Pregnancy } from './types';

/* Hafta sayımı son reglin ilk gününden başlar, tahmini doğum 280. gündür. */
export const TERM = 280;
export const startOf = (g: Pick<Pregnancy, 'dt'>): Day => g.dt - TERM;
export const dayIn = (g: Pick<Pregnancy, 'dt'>, n: Day) => n - startOf(g);
export const weekOf = (g: Pick<Pregnancy, 'dt'>, n: Day) => Math.floor(dayIn(g, n) / 7);
export const weeksText = (d: number) => `${Math.floor(d / 7)} hafta${d % 7 ? ` ${d % 7} gün` : ''}`;
/** Takvimin sürdüğü günler; açık olanın sonu yoktur. */
export const spans = (p: Pick<Plan, 'geb' | 'gebs'>): [Day, Day][] => [
  ...p.gebs.map((g): [Day, Day] => [startOf(g), g.son]),
  ...(p.geb ? [[startOf(p.geb), Infinity] as [Day, Day]] : []),
];
/** İlk iki hafta henüz regl ve sonrasıdır; sorular ondan sonra hamileliğe göre değişir. */
const SETTLED = 14;
export const isPregnantDay = (p: Plan, n: Day) => !!p.geb && dayIn(p.geb, n) >= SETTLED;
export const inPast = (p: Plan, n: Day): PastPregnancy | undefined => p.gebs.find((g) => n >= startOf(g) + SETTLED && n <= g.son);

export const trimester = (week: number): 1 | 2 | 3 => (week < 13 ? 1 : week < 28 ? 2 : 3);
export const TRIMESTERS = [[0, 91, '1. trimester'], [91, 196, '2. trimester'], [196, 280, '3. trimester']] as const;

/** Sağlık Bakanlığı Doğum Öncesi Bakım Yönetim Rehberi (2018): en az dört izlem. */
export const CHECKUPS = [
  { from: 0, to: 14, name: '1. kontrol', when: 'ilk 14 hafta içinde' },
  { from: 18, to: 24, name: '2. kontrol', when: '18 ile 24. haftalar arasında' },
  { from: 24, to: 28, name: '3. kontrol', when: '24 ile 28. haftalar arasında' },
  { from: 36, to: 38, name: '4. kontrol', when: '36 ile 38. haftalar arasında' },
] as const;
export function checkupRange(g: Pregnancy, i: number): [Day, Day] {
  const s = startOf(g);
  const k = CHECKUPS[i]!;
  return [s + k.from * 7, s + k.to * 7 + (i ? 6 : -1)];
}
export const checkupText = (g: Pregnancy, i: number) => {
  const [a, b] = checkupRange(g, i);
  return i ? fmtRange(a, b) : `${fmtDay(b)} gününe kadar`;
};

export const DANGERS = [
  'Vajinal kanama', 'Şiddetli baş ağrısı ya da bulanık görme', 'Yüzde, ellerde ya da bacaklarda şişme', 'Karın ağrısı', 'Ateş',
  'Şiddetli bulantı ve kusma', 'Zor ya da sık nefes alma', 'Suyun gelmesi', 'Bebeğin hareketlerinin azalması',
  'Nedeni bilinmeyen kaşıntı', 'Günlük işlerini yapamayacak kadar halsizlik', 'Havale (nöbet) geçirme',
] as const;

/** Better Health Victoria'daki haftalar. Arada kalan haftada en yakın önceki bilgi gösterilir. */
const GROWTH: readonly { week: number; cm?: number; text: string }[] = [
  { week: 6, cm: 0.3, text: 'Boyu yaklaşık 3 milimetre.' },
  { week: 7, text: 'Kalbi atmaya başladı.' },
  { week: 8, cm: 1.3, text: 'Boyu yaklaşık 1,3 santimetre.' },
  { week: 10, cm: 2.5, text: 'Bütün organları oluştu, bundan sonra büyüyüp olgunlaşacak.' },
  { week: 12, text: 'El ve ayak parmakları ayırt edilebiliyor.' },
  { week: 13, cm: 7, text: 'Boyu 7 santimetreyi geçti.' },
  { week: 14, text: 'Ses telleri oluştu, tırnakları çıkıyor.' },
  { week: 16, cm: 14, text: 'Kaşları, kirpikleri ve tat tomurcukları var.' },
  { week: 20, cm: 21, text: 'Boğuk sesleri duyabiliyor, parmak izleri oluştu.' },
  { week: 24, cm: 33, text: 'Göz kapakları ayrıldı, nefes alma hareketleri yapıyor.' },
  { week: 28, cm: 37, text: 'Ağırlığı yaklaşık 1 kilo.' },
  { week: 32, text: 'Zamanının çoğunu uyuyarak geçiriyor, hareketleri güçlü.' },
  { week: 36, cm: 46, text: 'Boyu yaklaşık 46 santimetre.' },
  { week: 40, cm: 51, text: 'Boyu yaklaşık 51 santimetre.' },
];
export const LONGEST = 51;
export function growthAt(week: number) {
  const past = GROWTH.filter((x) => x.week <= week);
  return { info: past.at(-1), cm: past.filter((x) => x.cm).at(-1)?.cm };
}

export const TODOS = ['Doğum yapılacak hastaneyi seç', 'Kan grubunu öğren', 'İzin tarihlerini konuş', 'Hastane çantasını hazırla', 'Hastaneye nasıl gidileceğini planla'];
export const newPregnancy = (dt: Day, ac: Day): Pregnancy => ({ dt, ac, kont: [], ran: [], liste: TODOS.map((ad) => ({ ad, ok: false })) });
/** Son regle göre girilen günün kabul edilen aralığı (bugünden geriye). */
export const START_MAX = 300;

/** İşaretlenen sorunun hemen altında çıkan uyarı. */
export function warningsFor(p: Plan, n: Day, g: DayLog, ask: 'f' | 'h' | 'p' | string): string[] {
  if (!p.geb || !isPregnantDay(p, n)) return [];
  const out: string[] = [];
  if (ask === 'f' && g.f) out.push('Hamilelikte kanama olursa bekleme, bir sağlık kuruluşuna başvur. Acilse 112’yi ara.');
  if (ask === 'h' && g.h === 'az') out.push('Hareketler azaldıysa ya da alıştığından farklıysa bekleme, hemen doktorunu ya da ebeni ara.');
  if (ask === 'h' && g.h === 'yok' && dayIn(p.geb, n) >= 168) out.push('24. haftaya kadar hareket hissetmediysen doktoruna ya da ebene söyle.');
  if (ask === 'p' && g.p === 3) out.push('Karnında şiddetli ağrı varsa bekleme, bir sağlık kuruluşuna başvur.');
  return out;
}
/** Bebeğin hareketleri 16. haftadan sonra sorulur. */
export const asksMovement = (p: Plan, n: Day) => !!p.geb && dayIn(p.geb, n) >= 112;

export type NextUp = { n: Day; when: string; name: string; sub: string };
/** Yaklaşan randevular ve sıradaki önerilen kontrol. */
export function nextUp(g: Pregnancy, T: Day, count: number): NextUp[] {
  const out: NextUp[] = g.ran.filter((r) => r.n >= T).map((r) => ({ n: r.n, when: fmtDay(r.n), name: r.ad, sub: r.n === T ? 'Bugün' : `${r.n - T} gün sonra` }));
  const i = CHECKUPS.findIndex((_, k) => !g.kont.includes(k) && checkupRange(g, k)[1] >= T);
  if (i >= 0) {
    const [a, b] = checkupRange(g, i);
    out.push({ n: Math.max(a, T), when: a <= T ? 'Şimdi' : fmtDay(a), name: CHECKUPS[i]!.name, sub: a <= T ? `${fmtDay(b)} gününe kadar` : CHECKUPS[i]!.when });
  }
  return out.sort((a, b) => a.n - b.n).slice(0, count);
}

export type PregnancyReport = {
  day: number; week: number; tri: 1 | 2 | 3;
  tris: { name: string; from: Day; to: Day; done: number }[];
  /** Son 14 günün hareket kaydı; hiç kayıt yoksa boş. */
  moves: { n: Day; v: DayLog['h'] }[];
  top: [string, number][];
  visited: number;
};
export function pregnancyReport(d: Data, g: Pregnancy, T: Day): PregnancyReport {
  const s = startOf(g);
  const day = dayIn(g, T);
  const week = Math.floor(day / 7);
  const count = new Map<string, number>();
  for (const [k, log] of Object.entries(d.log)) {
    if (+k < s + SETTLED || +k > T) continue;
    for (const x of log.x ?? []) count.set(x, (count.get(x) ?? 0) + 1);
  }
  const moves = Array.from({ length: 14 }, (_, i) => ({ n: T - 13 + i, v: d.log[T - 13 + i]?.h }));
  return {
    day, week, tri: trimester(week),
    tris: TRIMESTERS.map(([a, b, name]) => ({ name, from: s + a, to: s + b - 1, done: Math.max(0, Math.min(1, (day - a) / (b - a))) })),
    moves: moves.some((x) => x.v) ? moves : [],
    top: [...count].sort((a, b) => b[1] - a[1]).slice(0, 5),
    visited: g.kont.length,
  };
}
/** Takvimde yeni haftanın başladığı günler. */
export const weekStart = (g: Pregnancy, n: Day) => {
  const d = dayIn(g, n);
  return d > 0 && d <= 294 && d % 7 === 0 ? d / 7 : 0;
};
export const yearOf = (n: Day) => parts(n).y;
