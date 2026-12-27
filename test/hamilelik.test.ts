import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { createCalc } from '../src/core/calc';
import { demoData } from '../src/core/demo';
import { asksMovement, checkupRange, dayIn, nextUp, pregnancyReport, warningsFor, weeksText } from '../src/core/pregnancy';
import { emptyPlan } from '../src/core/lists';
import type { Data } from '../src/core/types';
import { T, withCycles } from './ortak';

const open = (d: Data, day: number) => A.openPregnancy(d, T - day + 280, T);
test('tarihten hafta hesabı: son regl ve doğum günü aynı yere çıkar', () => {
  assert.equal(A.dueFrom('sat', T - 100, T), T + 180);
  assert.equal(A.dueFrom('dog', T + 180, T), T + 180);
  assert.equal(typeof A.dueFrom('sat', T + 1, T), 'string');
  assert.equal(typeof A.dueFrom('sat', T - 301, T), 'string');
  assert.equal(typeof A.dueFrom('dog', T + 281, T), 'string');
  assert.equal(typeof A.dueFrom('dog', null, T), 'string');
  assert.equal(weeksText(dayIn({ dt: T + 180 }, T)), '14 hafta 2 gün');
  assert.equal(weeksText(140), '20 hafta');
});
test('takvim açıkken regl tahmini ve evre yok', () => {
  const c = createCalc(open(withCycles([28, 28, 28], 50), 50), T);
  assert.equal(c.cycle.next, null);
  assert.equal(c.phase(), null);
  assert.equal(c.expected().size, 0);
  assert.equal(c.ring().dots.length, 40);
});
test('kapanınca bekler; ilk regl yeni döngü açar, hamilelik döngü sayılmaz', () => {
  const d = A.closePregnancy(open(withCycles([28, 28, 28], 100), 100), T);
  assert.equal(d.plan.geb, null);
  assert.equal(createCalc(d, T).cycle.waiting, true);
  assert.equal(createCalc(d, T).summary.big, 'Bekliyor');
  const later = A.startPeriod(d, T);
  const c = createCalc(later, T).cycle;
  assert.deepEqual([c.waiting, c.day, c.rounds.length], [false, 1, 3]);
});
test('geç kapatılan takvim: seçilen günden sonraki regller yerinde durur', () => {
  let d = open(withCycles([28, 28, 28], 340), 300);
  for (const s of [T - 38, T - 10]) for (let i = 0; i < 5; i++) d = A.setDay(d, s + i, { f: 2 });
  const c = createCalc(A.closePregnancy(d, T, T - 60), T).cycle;
  assert.deepEqual([c.waiting, c.day, c.rounds.at(-1)?.len], [false, 11, 28]);
  const late = A.closePregnancy(d, T);
  assert.equal(createCalc(late, T).cycle.waiting, true);
  assert.deepEqual(createCalc(A.setEnd(late, T, T - 60), T).cycle, c);
});
test('kapanırken süren kanama regl sayılmaz; kişi regl derse ilk gününden başlar', () => {
  let d = open(withCycles([28, 28, 28], 100), 100);
  for (let i = 3; i >= 0; i--) d = A.setDay(d, T - i, { f: 3 });
  d = A.closePregnancy(d, T);
  assert.equal(createCalc(d, T).cycle.waiting, true);
  const on = A.startPeriod(d, T);
  assert.deepEqual([createCalc(on, T).cycle.waiting, createCalc(on, T).cycle.day, on.log[T]?.f], [false, 4, 3]);
});
test('son regl sonradan yazılırsa kapanan takvim ondan önce bitmiş sayılır', () => {
  const none: Data = { plan: { ...emptyPlan(), basladi: true }, log: {} };
  const d = A.begin(A.closePregnancy(open(none, 280), T), T, T - 20, 5, 28);
  assert.deepEqual([createCalc(d, T).cycle.waiting, createCalc(d, T).cycle.day], [false, 21]);
  /* Hamilelikten önceki regl düzeltilince takvim kısalmaz. */
  const before = A.closePregnancy(open(none, 100), T);
  assert.deepEqual(A.begin(before, T, T - 100, 5, 28).plan.gebs, before.plan.gebs);
});
test('bittiği gün: seçilebilecek ve önerilen gün', () => {
  assert.deepEqual([A.endFrom({ dt: T + 180 }, T), A.endFrom({ dt: T + 275 }, T)], [T - 86, T]);
  assert.deepEqual([A.endGuess({ dt: T + 5 }, T), A.endGuess({ dt: T - 60 }, T)], [T, T - 60]);
});
test('yanlışlıkla açılan takvim iz bırakmadan kalkar', () => {
  const d = withCycles([28, 28, 28], 20);
  assert.deepEqual(A.cancelPregnancy(open(d, 20)).plan, d.plan);
});
test('uyarılar işaretlenen sorunun altında', () => {
  const d = open(withCycles([], 200), 200);
  assert.match(warningsFor(d.plan, T, { f: 's' }, 'f')[0]!, /sağlık kuruluşuna başvur/);
  assert.match(warningsFor(d.plan, T, { h: 'az' }, 'h')[0]!, /hemen doktorunu/);
  assert.match(warningsFor(d.plan, T, { h: 'yok' }, 'h')[0]!, /24\. haftaya/);
  assert.match(warningsFor(d.plan, T, { p: 3 }, 'p')[0]!, /sağlık kuruluşuna/);
  assert.equal(warningsFor(d.plan, T, { f: 0, h: 'her', p: 1 }, 'h').length, 0);
  assert.equal(warningsFor(withCycles([], 5).plan, T, { f: 3 }, 'f').length, 0);
});
test('hareket sorusu 16. haftada başlar', () => {
  assert.equal(asksMovement(open(withCycles([], 111), 111).plan, T), false);
  assert.equal(asksMovement(open(withCycles([], 112), 112).plan, T), true);
});
test('kontroller, randevular ve yapılacaklar', () => {
  let d = demoData(T, true);
  const g = d.plan.geb!;
  assert.ok(nextUp(g, T, 3).some((x) => x.name === 'Doktor randevusu' && x.sub === '9 gün sonra'));
  for (let i = 1; i < 4; i++) assert.ok(checkupRange(g, i)[0] > checkupRange(g, i - 1)[0] && checkupRange(g, i)[1] > checkupRange(g, i)[0]);
  assert.equal(A.addVisit(d, { n: T - 1, ad: 'x' }, T), 'Bugün ya da sonrası için bir gün seç.');
  d = A.addVisit(d, { n: T + 2, ad: '' }, T) as Data;
  assert.deepEqual(d.plan.geb!.ran.map((r) => r.n), [T + 2, T + 9]);
  d = A.removeVisit(d, d.plan.geb!.ran[0]!);
  assert.equal(d.plan.geb!.ran.length, 1);
  d = A.toggleCheckup(A.toggleCheckup(d, 2), 0);
  assert.deepEqual(d.plan.geb!.kont, [1, 2]);
  d = A.addTodo(d, ' Beşik ') as Data;
  assert.equal(d.plan.geb!.liste.at(-1)!.ad, 'Beşik');
  assert.equal(typeof A.addTodo(d, ' '), 'string');
  const r = pregnancyReport(d, d.plan.geb!, T);
  assert.deepEqual([r.week, r.tri, r.visited], [24, 2, 2]);
});
test('hamileliğin bütün günlerinde hesap takılmaz', () => {
  for (let day = 0; day <= 330; day++) {
    const c = createCalc(open(withCycles([28], day), day), T);
    assert.equal(c.ring().dots.filter((x) => x.today).length, 1);
    assert.doesNotMatch(JSON.stringify([nextUp(c.data.plan.geb!, T, 3), pregnancyReport(c.data, c.data.plan.geb!, T)]), /NaN|undefined/);
  }
});
