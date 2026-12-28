import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { hasShares, heatOf, oddness, shareByPhase, topInPhase, trackerReport } from '../src/core/analysis';
import { createCalc } from '../src/core/calc';
import { comingUp } from '../src/core/cycle';
import { demoData } from '../src/core/demo';
import { emptyPlan } from '../src/core/lists';
import { planReminders } from '../src/core/reminders';
import { RING, ringSvg } from '../src/core/ring';
import type { Data } from '../src/core/types';
import { T, withCycles } from './ortak';

const empty = () => ({ plan: emptyPlan(), log: {} });
test('örnek kayıt: 6 gün kaldı, ±1 gün', () => {
  const c = createCalc(demoData(T), T);
  assert.equal(c.cycle.day, 23);
  assert.deepEqual([c.cycle.next?.left, c.cycle.next?.margin, c.cycle.next?.rough], [6, 1, false]);
  assert.deepEqual([c.summary.big, c.summary.unit], ['6', 'gün kaldı']);
});
test('kayıtsız açılış hiçbir hesapta takılmaz', () => {
  const c = createCalc(empty(), T);
  assert.equal(c.cycle.last, null);
  assert.equal(c.cycle.next, null);
  assert.equal(c.expected().size + c.fertile().days.size + c.patterns().length, 0);
  assert.equal(c.phase(), null);
  assert.equal(c.ring().dots.length, 28);
  assert.equal(heatOf(c.cycle, c.data), null);
  assert.equal(hasShares(c.cycle, c.data.log), false);
});
test('anormal döngü katılınca aralık genişler, çıkınca daralır', () => {
  const d = demoData(T);
  const wide = createCalc(A.toggleOut(d, d.plan.haric[0]!), T).cycle;
  assert.ok(wide.next!.margin >= 4);
  assert.ok(Math.abs(oddness(wide, 41)) > 7);
  assert.equal(createCalc(A.toggleOut(A.toggleOut(d, d.plan.haric[0]!), d.plan.haric[0]!), T).cycle.next!.margin, 1);
});
test('üç döngüden önce tahmin kaba: önce söylenen süre, yoksa ilk döngüler, o da yoksa 28 gün', () => {
  const next = (lens: number[], ago = 10) => createCalc(withCycles(lens, ago), T).cycle.next;
  assert.deepEqual([next([])?.len, next([])?.guess, next([])?.rough, next([])?.left], [28, true, true, 18]);
  assert.deepEqual([next([31])?.len, next([31])?.guess, next([31])?.margin], [31, false, 4]);
  assert.deepEqual([next([30, 32])?.len, next([30, 32])?.rough], [31, true]);
  assert.equal(next([28, 28, 28])?.rough, false);
  assert.equal(createCalc({ plan: emptyPlan(), log: {} }, T).cycle.next, null);
  /* Varsayılan sayıyla ne doğurgan günler gösterilir ne de regl hatırlatması kurulur. */
  const all = { dogurgan: true, regl: true, gizli: false };
  const told = (d: Data) => planReminders(createCalc(A.setSettings(d, all), T), new Date(2026, 11, 27, 12)).length;
  assert.deepEqual([told(withCycles([], 10)), told(withCycles([30], 10)) > 0], [0, true]);
  const ranges = (d: Data) => createCalc(A.setSettings(d, all), T).fertile().ranges.filter((r) => r[1] >= T).length;
  assert.deepEqual([ranges(withCycles([], 10)), ranges(withCycles([30], 10)) > 0], [0, true]);
  const d = withCycles([28, 28], 10);
  d.plan.tipik = 28;
  assert.deepEqual([createCalc(d, T).cycle.next?.rough, createCalc(d, T).cycle.next?.margin], [true, 3]);
  assert.equal(createCalc(withCycles([28, 28, 28], 10), T).cycle.next?.left, 18);
});
test('genel süre sonradan yazılır, sınır dışı kabul edilmez, boş kaldırır', () => {
  const d = withCycles([28], 10);
  const set = A.setUsual(d, ' 30 ');
  assert.ok(typeof set !== 'string' && set.plan.tipik === 30);
  assert.equal(createCalc(set as typeof d, T).cycle.next?.left, 20);
  assert.equal(typeof A.setUsual(d, '14'), 'string');
  assert.equal(typeof A.setUsual(d, 'abc'), 'string');
  assert.equal((A.setUsual(set as typeof d, '') as typeof d).plan.tipik, 0);
});
test('aralığın içinde, sonrasında ve uzun arada doğru söz', () => {
  const say = (ago: number) => createCalc(withCycles([28, 28, 28], ago), T).summary;
  assert.equal(say(27).big, 'Bugünlerde');
  assert.deepEqual([say(32).big, say(32).unit], ['3', 'gün geçti']);
  assert.equal(say(120).big, 'Ara verildi');
  assert.equal(createCalc(withCycles([28, 28, 28], 120), T).ring().dots.length, 28);
});
test('leke regl sayılmaz; on gün içinde yeniden başlayan kanama aynı regldir', () => {
  const d = withCycles([28, 28, 28], 10);
  assert.equal(createCalc(A.setAsk(d, T, 'f', 's'), T).cycle.day, 11);
  const gap = A.setDay(withCycles([], 4, 2), T - 1, { f: 1 });
  assert.equal(createCalc(gap, T).cycle.periods.length, 1);
  /* 1–5. günler regl, iki kuru gün, sekizinci gün hafif: yeni bir döngü başlamaz. */
  const light = A.setDay(withCycles([28, 28, 28], 7), T, { f: 1 });
  assert.deepEqual([createCalc(light, T).cycle.day, createCalc(light, T).cycle.rounds.length, createCalc(light, T).cycle.next?.len], [8, 3, 28]);
  assert.equal(createCalc(A.setDay(withCycles([], 12, 2), T, { f: 2 }), T).cycle.periods.length, 2);
});
test('olağan dışı döngü ortalamaya kendiliğinden girmez, kişi isterse katar ve geri çıkarır', () => {
  const d = withCycles([28, 28, 28, 206], 10);
  const at = (x: typeof d) => createCalc(x, T).cycle;
  const long = at(d).rounds.at(-1)!;
  assert.deepEqual([long.len, long.odd, long.out, at(d).next?.len, at(d).next?.margin], [206, 'uzun', true, 28, 1]);
  const kept = A.toggleOut(d, long.start, true);
  assert.equal(at(kept).rounds.at(-1)!.out, false);
  assert.equal(at(kept).used.length, 4);
  assert.deepEqual(A.toggleOut(kept, long.start, true).plan, d.plan);
  assert.equal(at(withCycles([28, 28, 28, 56], 10)).rounds.at(-1)!.odd, 'uzun', 'yazılmamış tek regl');
  assert.equal(at(withCycles([28, 28, 28, 12], 10)).rounds.at(-1)!.odd, 'kisa');
  assert.ok(at(withCycles([35, 60, 40, 55, 70], 10)).rounds.every((r) => !r.odd), 'düzensiz döngü olağan sayılır');
  assert.ok(at(withCycles([95, 110, 120], 10)).next === null, 'hep çok uzunsa kendisi katmadan tahmin çıkmaz');
});
test('elle çıkarılan döngü sonradan olağan dışı olursa tek dokunuşla geri katılır', () => {
  const d = withCycles([28, 28, 28, 206], 10);
  const start = createCalc(d, T).cycle.rounds.at(-1)!.start;
  const both = A.withPlan(d, { haric: [start] });
  assert.equal(createCalc(A.toggleOut(both, start, true), T).cycle.rounds.at(-1)!.out, false);
});
test('beklenen regl geciktiyse sonrası için tahmin gösterilmez', () => {
  const d = A.setSettings(withCycles([28, 28, 28], 40), { dogurgan: true, regl: true });
  const c = createCalc(d, T);
  assert.equal(c.summary.unit, 'gün geçti');
  assert.equal(c.expected().size, 0);
  assert.ok([...c.fertile().days.keys()].every((n) => n < T));
  assert.equal(c.phase(), null);
  assert.ok(c.ring().dots.some((x) => x.today));
  const now = createCalc(A.startPeriod(d, T), T);
  assert.ok(now.expected().size > 0 && [...now.fertile().days.keys()].some((n) => n > T));
});
test('regl başladı: bugün ilk gün olur, önceki döngü tamamlanır', () => {
  const c = createCalc(A.startPeriod(demoData(T), T), T).cycle;
  assert.deepEqual([c.day, c.bleeding, c.rounds.at(-1)?.len], [1, true, 22]);
});
test('takvimde hızlı işaretleme açılır kapanır, dolu günün öteki kayıtlarını korur', () => {
  const d = A.toggleBleed(A.setAsk(empty(), T, 'p', 0), T);
  assert.deepEqual(d.log[T], { p: 0, f: 2 });
  assert.deepEqual(A.toggleBleed(d, T).log[T], { p: 0 });
  assert.deepEqual(A.toggleBleed(A.toggleBleed(empty(), T), T).log, {});
});
test('evreler döngüyü boşluksuz böler; çok kısa döngüde ve hormonda gösterilmez', () => {
  const c = createCalc(withCycles([28, 28, 28], 10), T);
  const p = c.phase()!;
  p.spans.slice(1).forEach((s, i) => assert.equal(s.from, p.spans[i]!.to + 1));
  assert.equal(p.spans.at(-1)!.to + 1, c.cycle.next!.day);
  assert.equal(createCalc(withCycles([18, 18, 18], 8), T).phase(), null);
  const h = withCycles([28, 28, 28], 10);
  assert.equal(createCalc(A.setSettings(h, { hormon: true, dogurgan: true }), T).phase(), null);
  assert.equal(createCalc(A.setSettings(h, { hormon: true, dogurgan: true }), T).fertile().ranges.length, 0);
});
test('tekrar edenler önümüzdeki günlere düşer', () => {
  const c = createCalc(demoData(T), T);
  const near = comingUp(c.patterns(), T);
  assert.ok(near.length >= 2);
  assert.ok(near.every((x) => x.n >= T && x.n <= T + 10));
  assert.ok(near.flatMap((x) => x.names).includes('Tatlı isteği'));
});
test('analiz: evre payları, gün gün sıklık, kendi takibi', () => {
  const c = createCalc(demoData(T), T);
  const s = shareByPhase(c.cycle, c.data.log, 'p');
  assert.ok(s.regl.hit > s.folik.hit);
  const h = heatOf(c.cycle, c.data)!;
  assert.ok(h.rows.every((r) => r.cells.length === h.days && r.cells.every((x) => x >= 0 && x <= 1)));
  assert.ok(topInPhase(c.cycle, c.data.log, 'regl').length > 0);
  const r = trackerReport(c.data.log, c.data.plan.takip.find((x) => x.tur === 'sayi')!, T)!;
  assert.ok(r.avg >= 1 && r.avg <= 5 && r.days.length === 30 && r.before !== null);
});
test('halka: noktalar karenin içinde, tek bir bugün var', () => {
  for (const d of [demoData(T), demoData(T, true), withCycles([28, 28, 28], 35), withCycles([60, 60, 60], 3)]) {
    const ring = createCalc(A.setSettings(d, { dogurgan: true }), T).ring();
    assert.equal(ring.dots.filter((x) => x.today).length, 1);
    assert.ok(ring.dots.every((x) => x.x - x.r > 0 && x.x + x.r < RING && x.y - x.r > 0 && x.y + x.r < RING));
    assert.doesNotMatch(ringSvg(ring, { acc: '#111', mid: '#222', card: '#333', ink: '#444' }, 300), /undefined|NaN/);
  }
});
test('yılın her günü hesap yapılır', () => {
  for (let i = 0; i < 366; i++) {
    const c = createCalc(demoData(T + i), T + i);
    assert.equal(c.cycle.next?.left, 6);
    assert.doesNotMatch(c.summary.note, /undefined|NaN/);
  }
});
