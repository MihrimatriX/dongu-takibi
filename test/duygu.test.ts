import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCalc } from '../src/core/calc';
import { demoData } from '../src/core/demo';
import { emptyPlan } from '../src/core/lists';
import { effectsOf, longLow, moodByPhase, moodCurve, moodYear, topFeelings } from '../src/core/mood';
import type { Log, Mood } from '../src/core/types';
import { T } from './ortak';

const days = (n: number, m: Mood, skip = 0): Log => Object.fromEntries(Array.from({ length: n }, (_, i) => [T - i - skip, { m }]));
test('iki hafta düşükse not çıkar, kısa sürerse ya da araya iyi günler girerse çıkmaz', () => {
  assert.equal(longLow(days(15, 2), T), true);
  assert.equal(longLow(days(8, 1), T), false);
  assert.equal(longLow({ ...days(15, 2), ...days(5, 4) }, T), false);
  assert.equal(longLow({}, T), false);
});
test('grafik beş kayıttan önce açılmaz', () => {
  assert.equal(moodCurve(days(4, 3), T), null);
  const c = moodCurve({ ...days(10, 4), ...days(10, 2, 35) }, T)!;
  assert.deepEqual([c.avg, c.diff], [4, 2]);
});
test('evre, etken, duygu ve yıl görünümü', () => {
  const d = demoData(T);
  const c = createCalc(d, T).cycle;
  assert.ok(moodByPhase(d, c));
  assert.equal(moodByPhase({ plan: { ...emptyPlan(), basladi: true }, log: {} }, createCalc({ plan: emptyPlan(), log: {} }, T).cycle), null);
  const e = effectsOf(d.log, T);
  assert.ok(e.length >= 3 && e.length <= 6);
  assert.ok(e[0]!.diff >= e.at(-1)!.diff);
  assert.ok(topFeelings(d.log, T).length > 0);
  const y = moodYear(d.log, T);
  assert.equal(y.length, 12);
  assert.equal(y.at(-1)!.days.length, 27);
  assert.deepEqual(y.map((x) => x.title).at(0), 'Oca');
});
