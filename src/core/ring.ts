import { fertileOf, type Cycle } from './cycle';
import { bled } from './cycle';
import { dayIn, TERM } from './pregnancy';
import type { Data, Day } from './types';

/*
 * Halkanın çizimi: her nokta bir gün. Uygulama da widget da aynı noktaları kullanır.
 * Ölçüler 300 birimlik karededir; ilk gün en üsttedir, saat yönünde ilerler.
 */
export type DotKind = 'regl' | 'beklenen' | 'gecen' | 'gelecek';
export type Dot = { x: number; y: number; r: number; kind: DotKind; today: boolean; past: boolean };
export type Ring = { dots: Dot[]; arc: string };
export const RING = 300;
const MID = RING / 2;
const R = 126;
/** Bundan uzun bir döngüde noktalar seçilemez; kayıt eksiktir, boş halka çizilir. */
const MOST = 70;
const EMPTY = 28;

const angle = (i: number, n: number) => (i / n) * 2 * Math.PI - Math.PI / 2;
const round = (x: number) => Math.round(x * 10) / 10;
const point = (i: number, n: number, radius = R) => {
  const a = angle(i, n);
  return { x: round(MID + radius * Math.cos(a)), y: round(MID + radius * Math.sin(a)) };
};

export function cycleRing(c: Cycle, d: Data): Ring {
  const span = Math.max(c.day, c.next ? c.next.len + c.next.margin : 0, 21);
  const empty = !c.last || c.waiting || span > MOST;
  const n = empty ? EMPTY : span;
  const size = Math.min(8.5, ((Math.PI * R) / n) * 0.68);
  const start = c.last?.start ?? 0;
  const dots = Array.from({ length: n }, (_, i): Dot => {
    const day = start + i;
    const kind: DotKind = empty ? 'gelecek'
      : bled(d.log[day]) && day <= c.T ? 'regl'
      : c.next && day >= c.next.from && day <= c.next.to ? 'beklenen'
      : i < c.day ? 'gecen' : 'gelecek';
    const small = kind === 'gecen' || kind === 'gelecek';
    return { ...point(i, n), r: round(small ? size * 0.66 : kind === 'regl' ? size : size - 0.6), kind, today: !empty && i === c.day - 1, past: i < c.day };
  });
  const range = empty ? undefined : fertileOf(c, d.plan).ranges.filter(([, b]) => b >= start).find(([a]) => a < start + n);
  let arc = '';
  if (range) {
    const at = (day: Day) => Math.max(0, Math.min(n - 1, day - start));
    const [a, b] = [at(range[0]), at(range[1])];
    const [p, q] = [point(a, n, 144), point(b, n, 144)];
    arc = `M${p.x} ${p.y}A144 144 0 ${(b - a) / n > 0.5 ? 1 : 0} 1 ${q.x} ${q.y}`;
  }
  return { dots, arc };
}

/** Hamilelikte her nokta bir hafta; kırk hafta. */
export function weekRing(dt: Day, T: Day): Ring {
  const weeks = TERM / 7;
  const day = dayIn({ dt }, T);
  const now = Math.min(weeks - 1, Math.floor(day / 7));
  return {
    arc: '',
    dots: Array.from({ length: weeks }, (_, i): Dot => {
      const kind: DotKind = i < now ? 'regl' : i === now ? 'gecen' : 'gelecek';
      return { ...point(i, weeks), r: i === now ? 6.4 : 6.2, kind, today: i === now, past: i <= now };
    }),
  };
}

export type RingColors = Record<'acc' | 'mid' | 'card' | 'ink', string>;
/** Noktanın boyası; uygulama da widget da buradan alır. */
export function dotPaint(d: Dot, t: RingColors) {
  if (d.kind === 'regl') return { fill: t.acc };
  if (d.kind === 'beklenen') return { fill: t.card, stroke: t.acc, strokeWidth: 1.8, strokeDasharray: '3 2.6' };
  if (d.kind === 'gecen') return { fill: t.mid };
  return { fill: t.card, stroke: t.mid, strokeWidth: 1.2 };
}
/** Widget için halkanın SVG metni; widget'ta kesik çizgi yerine düz çizgi daha okunaklı. */
export function ringSvg(ring: Ring, t: RingColors, size: number): string {
  const body = ring.dots.map((d) => {
    const p = dotPaint(d, t);
    const halo = d.today ? `<circle cx="${d.x}" cy="${d.y}" r="${d.r + 5}" fill="${t.card}" stroke="${t.ink}" stroke-width="3"/>` : '';
    const line = p.stroke ? ` stroke="${p.stroke}" stroke-width="${d.kind === 'beklenen' ? 2.4 : 1.4}"` : '';
    return `${halo}<circle cx="${d.x}" cy="${d.y}" r="${d.r}" fill="${p.fill}"${line}/>`;
  }).join('');
  const arc = ring.arc ? `<path d="${ring.arc}" fill="none" stroke="${t.acc}" stroke-width="3" stroke-linecap="round"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${RING} ${RING}">${body}${arc}</svg>`;
}
