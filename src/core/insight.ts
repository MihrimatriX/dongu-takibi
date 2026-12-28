import { bled, phasesOf, PHASE_IDS, type Cycle, type PhaseId } from './cycle';
import { ASK, nameOf, NUM_IDS, NUMS } from './lists';
import { avgMood, countNames, moodsIn } from './mood';
import { decimal, lower } from './text';
import type { Ask, Data, Day, DayLog, Log } from './types';

/* Kişinin kendi kayıtlarından çıkan, teşhis koymayan özetler. */

/** `iyi`: olağan aralıkta. `bak`: danışmaya değer. `bilgi`: yalnız sayı. */
export type Check = { id: string; title: string; value: string; state: 'iyi' | 'bak' | 'bilgi'; text: string; article: string };
/** NHS'in verdiği aralıklar: döngü 21–35 gün, regl 2–7 gün. */
export const NORMAL = { cycle: [21, 35], bleed: [2, 7] } as const;
const RECENT = 90;

export function checksOf(c: Cycle, d: Data): Check[] {
  const out: Check[] = [];
  if (d.plan.geb || !c.last) return out;
  const { T } = c;
  const [lo, hi] = NORMAL.cycle;
  if (c.avg !== null && !d.plan.ayar.hormon) {
    const ok = c.avg >= lo && c.avg <= hi;
    out.push({
      id: 'uzunluk', title: 'Döngü uzunluğu', value: `${decimal(c.avg, 0)} gün`, state: ok ? 'iyi' : 'bak', article: 'duzensiz',
      text: ok ? `${lo}–${hi} gün arası olağan kabul edilir.` : `Olağan aralık ${lo}–${hi} gün. Hep böyleyse bir sağlık uzmanına danış.`,
    });
  }
  /* İlk ekranda regl süresi 5 gün varsayılır; ikinci regle kadar kişinin yazdığı bir süre gibi gösterilmez. */
  const long = c.bleed > NORMAL.bleed[1];
  if (c.rounds.length || long) {
    out.push({
      id: 'sure', title: 'Regl süresi', value: `${decimal(c.bleed, 0)} gün`, state: long ? 'bak' : 'iyi', article: 'kanama',
      text: long ? '7 günden uzun süren regl için bir sağlık uzmanına danış.' : '2–7 gün arası olağan kabul edilir.',
    });
  }
  if (c.used.length >= 3 && !d.plan.ayar.hormon) {
    out.push({
      id: 'fark', title: 'Döngüler arası fark', value: `${c.max - c.min} gün`, state: 'bilgi', article: 'duzensiz',
      text: `En kısa ${c.min}, en uzun ${c.max} gün. Fark büyüdükçe tahminin aralığı genişler.`,
    });
  }
  /* Reglin hemen öncesindeki ve sonrasındaki leke ara kanama sayılmaz. */
  const near = (n: Day) => c.periods.some((p) => n >= p.start - 2 && n <= p.end + 2);
  let between = 0;
  let strong = 0;
  for (let n = T - RECENT + 1; n <= T; n++) {
    const g = d.log[n];
    if (!g) continue;
    if ((g.f === 's' || bled(g)) && !near(n)) between++;
    if (g.p === 3) strong++;
  }
  if (between) out.push({ id: 'ara', title: 'Regl dışında kanama', value: `${between} gün`, state: 'bak', article: 'danis', text: `Son ${RECENT} günde yazdıkların. Yineliyorsa bir sağlık uzmanına danış.` });
  if (strong) out.push({ id: 'agri', title: 'Şiddetli ağrı', value: `${strong} gün`, state: strong >= 3 ? 'bak' : 'bilgi', article: 'agri', text: `Son ${RECENT} günde. Ağrı işini gücünü engelliyorsa bir sağlık uzmanına danış.` });
  if (c.next && T > c.next.to && !c.waiting) out.push({ id: 'gec', title: 'Beklenen regl', value: `${T - c.next.to} gün geçti`, state: 'bak', article: 'gecikme', text: 'Birkaç günlük gecikme olağandır. Hamilelik ihtimali varsa test yap.' });
  return out;
}

export type Habit = { total: number; streak: number; best: number; month: number; days: { n: Day; on: boolean }[] };
/** Kayıt girilen günler. Bugün daha yazılmadıysa seri bozulmuş sayılmaz. */
export function habitOf(log: Log, T: Day): Habit {
  const all = Object.keys(log).map(Number).filter((n) => n <= T).sort((a, b) => a - b);
  const has = new Set(all);
  let best = 0;
  let run = 0;
  all.forEach((n, i) => { run = i && all[i - 1] === n - 1 ? run + 1 : 1; best = Math.max(best, run); });
  let streak = 0;
  for (let n = has.has(T) ? T : T - 1; has.has(n); n--) streak++;
  const days = Array.from({ length: 28 }, (_, i) => ({ n: T - 27 + i, on: has.has(T - 27 + i) }));
  return { total: all.length, streak, best, month: days.filter((x) => x.on).length, days };
}

const ORDER: Ask[] = ['f', 'p', 'm', 'e', 'a', 'c', 'h'];
/** Bir günün kaydı, okunur kısa parçalar halinde; not ayrı durur. */
export function dayParts(g: DayLog): string[] {
  const asks = ORDER.flatMap((k) => (g[k] === undefined ? [] : [`${ASK[k].title}: ${lower(nameOf<unknown>(ASK[k].options, g[k]))}`]));
  const nums = NUM_IDS.flatMap((k) => (g[k] === undefined ? [] : [`${NUMS[k].title}: ${decimal(g[k]!, NUMS[k].digits)} ${NUMS[k].unit}`]));
  return [...asks, ...(g.x ?? []), ...(g.d ?? []), ...(g.k ?? []).map((x) => `Etken: ${lower(x)}`), ...nums];
}
export type Entry = { n: Day; g: DayLog; text: string };
/** Yeniden eskiye günler; aranan söz kayıtta ya da notta geçmeli. */
export function journalOf(log: Log, T: Day, query = ''): Entry[] {
  const q = lower(query.trim());
  return Object.keys(log).map(Number).filter((n) => n <= T).sort((a, b) => b - a)
    .map((n) => ({ n, g: log[n]!, text: dayParts(log[n]!).join(', ') }))
    .filter((x) => (x.text || x.g.n) && (!q || lower(`${x.text} ${x.g.n ?? ''}`).includes(q)));
}

/** Önceki döngülerin aynı günü; en yeni üç kayıt. */
export function sameDay(c: Cycle, log: Log): Entry[] {
  if (!c.last || c.waiting || !c.day) return [];
  return [...c.rounds].reverse().filter((r) => c.day <= r.len).map((r) => r.start + c.day - 1)
    .flatMap((n) => {
      const text = log[n] ? dayParts(log[n]!).filter((x) => !/^(Su|Uyku|Kilo|Bazal|Etken)/.test(x)).join(', ') : '';
      return text ? [{ n, g: log[n]!, text }] : [];
    }).slice(0, 3);
}

export type Versus = { title: string; now: number; then: number; unit: string }[];
/** Bu döngünün ilk günleri ile öncekinin aynı günleri; iki yanda da kayıt yoksa satır çıkmaz. */
export function versusLast(c: Cycle, log: Log): { days: number; rows: Versus } | null {
  const r = c.rounds.at(-1);
  if (!r || !c.last || c.waiting || c.day < 3) return null;
  const days = Math.min(c.day, r.len);
  const read = (start: Day) => Array.from({ length: days }, (_, i) => log[start + i] ?? {});
  const [a, b] = [read(c.last.start), read(r.start)];
  const rows: Versus = [];
  const count = (title: string, asked: (g: DayLog) => boolean, hit: (g: DayLog) => boolean) => {
    if (a.some(asked) && b.some(asked)) rows.push({ title, unit: 'gün', now: a.filter(hit).length, then: b.filter(hit).length });
  };
  const average = (title: string, unit: string, pick: (g: DayLog) => number | undefined) => {
    const [x, y] = [a, b].map((l) => l.flatMap((g) => pick(g) ?? []));
    if (x!.length >= 3 && y!.length >= 3) rows.push({ title, unit, now: x!.reduce((p, q) => p + q, 0) / x!.length, then: y!.reduce((p, q) => p + q, 0) / y!.length });
  };
  count('Regl günü', bled, bled);
  count('Ağrılı gün', (g) => g.p !== undefined, (g) => (g.p ?? 0) > 0);
  count('Belirti yazılan gün', (g) => !!g.x?.length, (g) => !!g.x?.length);
  average('Ruh hali', '/ 5', (g) => g.m);
  average('Uyku', 'saat', (g) => g.u);
  return rows.length ? { days, rows } : null;
}

export type SymptomRow = { name: string; count: number; phases: Record<PhaseId, number> | null };
/** Son altı ayın belirtileri ve hangi evrede ne sıklıkta yazıldığı (0–1, evrenin kayıtlı günlerine oranı). */
export function symptomRows(c: Cycle, d: Data, most = 8): SymptomRow[] {
  const { T } = c;
  const names = Array.from({ length: 180 }, (_, i) => d.log[T - i]?.x ?? []).flat();
  const top = countNames(names).slice(0, most);
  if (!top.length) return [];
  const seen = Object.fromEntries(PHASE_IDS.map((k) => [k, 0])) as Record<PhaseId, number>;
  const hit = new Map<string, Record<PhaseId, number>>();
  if (!d.plan.geb && !d.plan.ayar.hormon) {
    for (const r of c.rounds.filter((x) => !x.out).slice(-8)) {
      for (const s of phasesOf(r.start, r.start + r.len, r.bleed) ?? []) {
        for (let n = s.from; n <= s.to; n++) {
          const g = d.log[n];
          if (!g) continue;
          seen[s.id]++;
          for (const x of g.x ?? []) {
            const at = hit.get(x) ?? (Object.fromEntries(PHASE_IDS.map((k) => [k, 0])) as Record<PhaseId, number>);
            at[s.id]++;
            hit.set(x, at);
          }
        }
      }
    }
  }
  return top.map(([name, count]) => {
    const at = hit.get(name);
    return { name, count, phases: at ? (Object.fromEntries(PHASE_IDS.map((k) => [k, seen[k] ? at[k] / seen[k] : 0])) as Record<PhaseId, number>) : null };
  });
}
/** Bugün ekranında hazır duran belirtiler: en sık yazdıkların, eksik kalırsa listenin başı. */
export function quickSymptoms(d: Data, list: string[], T: Day, count = 6): string[] {
  const used = countNames(Array.from({ length: 90 }, (_, i) => d.log[T - i]?.x ?? []).flat()).map((x) => x[0]).filter((x) => list.includes(x));
  const first = ['Kramp', 'Şişkinlik', 'Yorgunluk', 'Baş ağrısı', 'Bel ağrısı', 'Sivilce', 'Bulantı'].filter((x) => list.includes(x));
  const marked = (d.log[T]?.x ?? []).filter((x) => list.includes(x));
  const pick = [...new Set([...used, ...first, ...list])].slice(0, count);
  return [...pick, ...marked.filter((x) => !pick.includes(x))];
}

export const moodAverage = (log: Log, a: Day, b: Day) => {
  const l = moodsIn(log, a, b);
  return l.length ? avgMood(l) : null;
};
