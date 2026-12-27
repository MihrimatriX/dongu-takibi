import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { createCalc } from '../src/core/calc';
import { decodeBackup, encodeBackup } from '../src/core/codec';
import { momentOf } from '../src/core/date';
import { doctorReport, reportText } from '../src/core/doctor';
import { emptyPlan } from '../src/core/lists';
import { planReminders } from '../src/core/reminders';
import { loadData, saveData } from '../src/core/save';
import type { Data, Flow } from '../src/core/types';
import { widgetMeds, widgetMonth, widgetRing, widgetWeek } from '../src/core/widget';
import { memory, T } from './ortak';

/* Aynı sayıdan hep aynı sırayı üretir; hata çıkarsa tekrar bulunur. */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

test('rastgele kullanım: hiçbir sıra hesabı bozmaz, kayıt olduğu gibi geri okunur', () => {
  for (let seed = 1; seed <= 150; seed++) {
    const r = random(seed);
    const upTo = (n: number) => Math.floor(r() * n);
    let now = T - 500;
    let d: Data = { plan: { ...emptyPlan(), basladi: true }, log: {} };
    const { store } = memory();
    saveData(store, null, d);
    const keep = (x: Data | string) => { if (typeof x !== 'string') d = x; };
    const steps: (() => void)[] = [
      () => keep(A.begin(d, now, now - upTo(A.FIRST_MAX), 1 + upTo(9), [0, 15, 28, 90][upTo(4)]!)),
      () => keep(A.startPeriod(d, now)),
      () => { for (let i = upTo(8); i >= 0; i--) keep(A.setDay(d, now - i, { f: upTo(4) as Flow })); },
      () => keep(A.toggleBleed(d, now - upTo(60))),
      () => keep(A.setAsk(d, now, 'm', (1 + upTo(5)) as 1)),
      () => keep(A.setNote(d, now - upTo(9), 'not ' + upTo(99))),
      () => keep(A.openPregnancy(d, now + upTo(280) - 10, now)),
      () => keep(A.closePregnancy(d, now, now - upTo(40))),
      () => keep(A.setEnd(d, now, now - upTo(40))),
      () => keep(A.cancelPregnancy(d)),
      () => keep(A.addVisit(d, { n: now + upTo(30), ad: 'Kontrol' }, now)),
      () => keep(A.saveMed(d, { id: 'i' + upTo(3), ad: 'Demir', saat: upTo(1440), hat: r() < 0.7 })),
      () => keep(A.toggleTaken(d, now, d.plan.ilac[0]?.id ?? 'yok')),
      () => keep(A.removeMed(d, 'i' + upTo(3))),
      () => keep(A.setSettings(d, { dogurgan: r() < 0.5, hormon: r() < 0.2, regl: r() < 0.5, uyari: r() < 0.5, ruh: r() < 0.5, gizli: r() < 0.5, wgizli: r() < 0.5 })),
      () => { const x = createCalc(d, now).cycle.rounds.at(-1); if (x) keep(A.toggleOut(d, x.start, !!x.odd)); },
    ];
    for (let k = 0; k < 40; k++) {
      now += upTo(20);
      const before = d;
      steps[upTo(steps.length)]!();
      saveData(store, before, d);
      const c = createCalc(d, now);
      const at = `sıra ${seed}, adım ${k}`;
      const { cycle } = c;
      assert.ok(cycle.periods.every((p, i, l) => p.start <= p.end && (!i || p.start - l[i - 1]!.start >= 10)), at);
      assert.ok(cycle.rounds.every((x) => x.len > 0 && (!x.odd || x.out !== d.plan.dahil.includes(x.start) || d.plan.haric.includes(x.start))), at);
      if (cycle.next) assert.ok([cycle.next.day, cycle.next.margin, cycle.next.left].every(Number.isFinite) && cycle.next.starts.every((x) => x >= cycle.last!.start), at);
      c.ring(); c.fertile(); c.phase(); c.patterns(); c.expected();
      const text = [reportText(doctorReport(c)), JSON.stringify([widgetRing(c), widgetWeek(c), widgetMonth(c), widgetMeds(c), c.summary])].join();
      assert.ok(!/NaN|undefined|Infinity/.test(text), at + text);
      const plan = planReminders(c, momentOf(now, 12 * 60), 60);
      assert.ok(plan.length <= 60 && plan.every((x) => x.at.getTime() > momentOf(now, 12 * 60).getTime()), at);
      assert.ok(!d.plan.ayar.gizli || plan.every((x) => !/regl|Demir|Kontrol/i.test(x.title + x.body)), at);
      if (k % 8 === 7) {
        assert.deepEqual(loadData(store).data, d, at);
        assert.deepEqual(decodeBackup(encodeBackup(d, now), now), d, at);
      }
    }
  }
});
