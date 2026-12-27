import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCalc } from '../src/core/calc';
import { setSettings } from '../src/core/actions';
import { dayOf } from '../src/core/date';
import { demoData } from '../src/core/demo';
import { emptyPlan } from '../src/core/lists';
import { widgetMeds, widgetMonth, widgetRing, widgetWeek } from '../src/core/widget';

const T = dayOf(2026, 11, 27);
test('konu gizliyken widget yazılarında regl, hamilelik ya da ilaç adı geçmez', () => {
  for (const pregnant of [false, true]) {
    for (let k = 0; k < 40; k++) {
      const d = demoData(T, pregnant);
      const c = createCalc(setSettings(d, { wgizli: true }), T + k);
      const seen = JSON.stringify([widgetRing(c), widgetWeek(c).title, widgetMonth(c).title, widgetMeds(c).list.map((m) => m.ad)]);
      assert.doesNotMatch(seen, /regl|hamile|hafta|gebe|bebek/i);
      for (const m of d.plan.ilac) assert.ok(!seen.includes(m.ad));
    }
  }
});
test('açıkken ne sayıldığı yazar', () => {
  const c = createCalc(setSettings(demoData(T, false), { wgizli: false }), T);
  assert.match(widgetWeek(c).title, /Regl/);
});
test('ay takvimi tam haftalardan oluşur, her gün bir kez geçer', () => {
  const c = createCalc(demoData(T, false), T);
  const { weeks } = widgetMonth(c);
  assert.ok(weeks.every((w) => w.length === 7));
  assert.deepEqual(weeks.flat().filter((d) => !!d).map((d) => d.d), Array.from({ length: 31 }, (_, i) => i + 1));
});
test('hiç kayıt yokken de çizilecek bir şey var', () => {
  const c = createCalc({ plan: emptyPlan(), log: {} }, T);
  assert.equal(widgetRing(c).big, '–');
  assert.equal(widgetWeek(c).days.length, 7);
  assert.equal(widgetMeds(c).left, 0);
});
