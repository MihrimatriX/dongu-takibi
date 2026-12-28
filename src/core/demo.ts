import { toggleOut } from './actions';
import { emptyPlan } from './lists';
import { newPregnancy, TERM } from './pregnancy';
import type { Data, Day, DayLog, Discharge, Flow, Log, Mood } from './types';

/** Boş bir uygulamanın nasıl dolacağını gösteren uydurma kayıtlar; hiçbir yere yazılmaz. */
const LENS = [29, 28, 41, 27, 29, 28, 28, 30];
const BLEEDS = [5, 5, 6, 5, 4, 5, 5, 5, 5];
const FLOWS: Flow[] = [2, 3, 2, 1, 1, 1];
const GOOD = ['Spor', 'Arkadaşlar', 'Dinlenme', 'Uyku', 'Aile'];
const BAD = ['İş ya da okul', 'Uyku', 'Sağlık', 'İş ya da okul', 'Aile'];
const FEEL: Record<Mood, string[]> = {
  5: ['Mutlu', 'Enerjik', 'Umutlu'], 4: ['Mutlu', 'Sakin', 'Umutlu'], 3: ['Sakin', 'Hassas', 'Gergin'],
  2: ['Gergin', 'Üzgün', 'Kaygılı'], 1: ['Üzgün', 'Öfkeli', 'Hassas'],
};

export function demoData(T: Day, pregnant = false): Data {
  let seed = 11;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = <X>(l: X[]): X => l[Math.floor(rnd() * l.length)]!;
  const wave = (n: Day) => ((Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1) - 0.5) * 1.2;
  const log: Log = {};
  const add = (n: Day, g: DayLog) => {
    if (n <= T) log[n] = { ...log[n], ...g };
  };
  const starts: Day[] = [];
  let s = pregnant ? T - 171 : T - 22;
  starts[LENS.length] = s;
  for (let i = LENS.length - 1; i >= 0; i--) starts[i] = s -= LENS[i]!;
  starts.forEach((start, i) => {
    FLOWS.slice(0, BLEEDS[i]).forEach((f, k) => add(start + k, { f }));
    if (i < 2) return;
    add(start, { p: rnd() < 0.7 ? 3 : 2, m: 2, d: ['Gergin'], e: 1, x: ['Şişkinlik'] });
    add(start + 1, { p: 2, m: rnd() < 0.5 ? 2 : 3, e: 1 });
    if (rnd() < 0.7) add(start + 2, { p: 1, m: 3, e: 2 });
    add(start + 7, { p: 0, m: 4, e: 2 });
    if (rnd() < 0.8) add(start + 11, { p: 0, m: 5, e: 3 });
    add(start + 14, { p: rnd() < 0.3 ? 1 : 0, m: 4, e: 3 });
    if (pregnant && i === LENS.length) return;
    const len = LENS[i] ?? 30;
    add(start + 18, { p: 0, m: 4, e: 2 });
    add(start + len - 3, { p: 0, m: 2, d: ['Gergin'], e: 2, x: ['Tatlı isteği'] });
    add(start + len - 1, { p: 1, m: 2, d: ['Gergin'], e: 1, x: ['Baş ağrısı'] });
  });
  for (let n = T - 130; n < T; n++) {
    if (rnd() < 0.13) continue;
    const i = starts.findLastIndex((x) => x <= n);
    const before = pregnant && i === LENS.length ? 9 : (starts[i + 1] ?? T + 6) - n;
    const g: DayLog = { ...log[n] };
    g.m ??= Math.max(1, Math.min(5, Math.round((before <= 4 || n - starts[i]! < 2 ? 2.7 : 3.9) + (rnd() + rnd() - 1) * 1.5))) as Mood;
    if (rnd() < 0.8) g.k = [pick((g.m >= 4 ? rnd() < 0.85 : rnd() < 0.25) ? GOOD : BAD)];
    if (rnd() < 0.7) g.d ??= [pick(FEEL[g.m])];
    if (rnd() < 0.85) g.t = ['demo1'];
    if (n > T - 70) g.o = { demo2: 4 + Math.floor(rnd() * 5) - 3 };
    /* Ölçüler ayrı bir sıradan gelir; öteki örnek kayıtlar değişmesin. */
    const w = wave(n);
    g.u = Math.round((6.6 + g.m * 0.25 + w) * 2) / 2;
    if (n > T - 70) g.s = 5 + Math.round((w + 0.6) * 3);
    if (n % 5 === 0) g.w = Math.round((pregnant ? 58 + (n - T + 130) * 0.05 : 58.4 + w * 0.7) * 10) / 10;
    if (!pregnant) {
      const at = n - starts[i]!;
      if (n > T - 95) g.b = Math.round((36.4 + (before <= 14 ? 0.32 : 0) + w * 0.08) * 100) / 100;
      if (at > 5 && n % 2 === 0) g.a = (before > 20 ? 'yapis' : before > 16 ? 'krem' : before > 12 ? 'akici' : 'yapis') as Discharge;
      if (at < 2) g.x = [...new Set([...(g.x ?? []), 'Kramp', ...(at ? [] : ['Bel ağrısı'])])];
      else if (before <= 3 && before > 1) g.x = [...new Set([...(g.x ?? []), 'Yorgunluk'])];
    }
    if (pregnant && n > T - 150) {
      if (rnd() < 0.22) g.x = [pick(['Bel ağrısı', 'Mide yanması', 'Yorgunluk', 'Uykusuzluk'])];
      if (n > T - 26 && rnd() < 0.9) g.h = 'her';
    }
    log[n] = g;
  }
  const plan = emptyPlan();
  plan.basladi = true;
  plan.ayar.kurulum = true;
  plan.ilac = [{ id: 'demo1', ad: 'Vitamin', saat: 21 * 60, hat: true }];
  plan.takip = [{ id: 'demo2', ad: 'Kahve', tur: 'sayi', birim: 'fincan' }];
  if (pregnant) {
    const g = newPregnancy(T - 171 + TERM, T - 130);
    g.kont = [0, 1];
    g.ran = [{ n: T + 9, ad: 'Doktor randevusu' }];
    g.liste = g.liste.map((x, i) => ({ ...x, ok: i < 2 }));
    plan.geb = g;
  }
  return toggleOut({ plan, log }, starts[2]!);
}
