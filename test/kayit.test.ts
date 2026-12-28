import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { decodeBackup, encodeBackup } from '../src/core/codec';
import { iso } from '../src/core/date';
import { demoData } from '../src/core/demo';
import { CARDS, emptyPlan, NEW_SYMPTOMS, SYMPTOMS } from '../src/core/lists';
import { BACKUP_DAY, eraseData, loadData, LOCK, saveData } from '../src/core/save';
import type { Data } from '../src/core/types';
import { memory, T } from './ortak';

test('yazılan aynen okunur: döngü ve hamilelik', () => {
  for (const d of [demoData(T), demoData(T, true), A.closePregnancy(demoData(T, true), T)]) {
    const { store } = memory();
    saveData(store, null, d);
    const back = loadData(store);
    assert.deepEqual(back.data, d);
    assert.equal(back.damaged, false);
    assert.deepEqual(decodeBackup(encodeBackup(d, T), T), d);
  }
});
test('bir işaret yalnız o ayı, bir ayar yalnız planı yazar', () => {
  const { store, writes } = memory();
  const d = demoData(T);
  saveData(store, null, d);
  writes.length = 0;
  const one = A.setAsk(d, T, 'p', 2);
  saveData(store, d, one);
  assert.deepEqual(writes, ['m-2026-12']);
  writes.length = 0;
  saveData(store, one, A.setSettings(one, { ad: 'A' }));
  assert.deepEqual(writes, ['plan']);
});
test('yarıda kesilen yazma eski kaydı bozmaz', () => {
  const { store, m } = memory();
  let old: Data = { plan: { ...emptyPlan(), basladi: true }, log: {} };
  let next: Data = { plan: { ...emptyPlan(), basladi: true, tipik: 33 }, log: {} };
  for (let n = T - 300; n <= T; n++) {
    old = A.setNote(old, n, 'eski');
    next = A.setNote(next, n, 'yedek');
  }
  saveData(store, null, old);
  let left = 5;
  const full = { ...store, set: (k: string, v: string) => { if (!left--) throw new Error('yer yok'); m.set(k, v); } };
  assert.throws(() => saveData(full, old, next));
  assert.deepEqual(loadData(store).data, old);
  saveData(store, old, next);
  assert.deepEqual(loadData(store).data, next);
});
test('on yıllık kayıttan ilaç ve takip çabucak kalkar', () => {
  const log: Data['log'] = {};
  for (let n = T - 3650; n <= T; n++) log[n] = n % 3 ? { m: 3, t: ['a', 'b'], o: { su: 6 } } : { t: ['a'], o: { su: 1 } };
  const d: Data = { plan: { ...emptyPlan(), basladi: true }, log };
  const start = performance.now();
  const out = A.removeTracker(A.removeMed(d, 'a'), 'su');
  assert.ok(performance.now() - start < 500);
  assert.deepEqual(out.log[T % 3 ? T : T - 1], { m: 3, t: ['b'] });
  assert.equal(Object.keys(out.log).length, Object.values(log).filter((g) => g.m).length);
});
test('yazılabilen her döngü süresi yeniden açılınca da durur', () => {
  for (const x of ['15', '75', '90']) {
    const d = A.setUsual({ plan: { ...emptyPlan(), basladi: true }, log: {} }, x) as Data;
    assert.equal(decodeBackup(encodeBackup(d, T), T).plan.tipik, Number(x));
  }
});
test('ayın son kaydı silinince ay da kalkar', () => {
  const { store, m } = memory();
  const d: Data = { plan: { ...emptyPlan(), basladi: true }, log: { [T]: { p: 1 } } };
  saveData(store, null, d);
  assert.ok(m.has('m-2026-12'));
  saveData(store, d, A.setAsk(d, T, 'p', 1));
  assert.ok(!m.has('m-2026-12'));
});
test('bozuk kayıt silinmez, kenara konur; gerisi okunur ve ilk ekrana dönülmez', () => {
  const d = demoData(T);
  const { store, m } = memory();
  saveData(store, null, d);
  const whole = Object.keys(d.log).length;
  m.set('m-2026-12', '{"2026-12-01":{"f"');
  m.set('plan', 'x');
  const back = loadData(store);
  assert.equal(back.damaged, true);
  assert.equal(m.get('bozuk-plan'), 'x');
  assert.ok(m.has('bozuk-m-2026-12'));
  assert.equal(back.data.plan.basladi, true);
  assert.ok(Object.keys(back.data.log).length > whole / 2);
});
test('alanlar tek tek denetlenir', () => {
  const { store } = memory({
    plan: JSON.stringify({ basladi: true, tipik: 900, bel: ['a', 'a', ' ', 5, 'x'.repeat(80)], ilac: [{ id: 'a b', ad: 'x' }, { id: 'ok', ad: 'Demir', saat: 9999, hat: 1 }], takip: 'x', ayar: { renk: 'pembe', gun: 4, saat: -5, ad: 'A'.repeat(99), sira: ['takip', 'yok', 'takip'], kapali: ['evre', 'zz'] } }),
    'm-2026-12': JSON.stringify({ '2026-12-05': { f: 9, p: 2, m: 'gergin', x: 'y', n: 5, t: ['ok', '<b>'], o: { su: 'çok', a: 3 } }, '2026-12-06': { f: 7 } }),
  });
  const { plan, log } = loadData(store).data;
  assert.equal(plan.tipik, 0);
  assert.deepEqual(plan.bel, ['a', 'x'.repeat(24), ...NEW_SYMPTOMS]);
  assert.deepEqual(plan.ilac, [{ id: 'ok', ad: 'Demir', saat: 1260, hat: false }]);
  assert.deepEqual([plan.ayar.renk, plan.ayar.gun, plan.ayar.saat, plan.ayar.ad.length], ['gul', 2, 1200, 20]);
  assert.equal(plan.ayar.sira[0], 'takip');
  assert.deepEqual([...plan.ayar.sira].sort(), CARDS.map((x) => x[0]).sort());
  assert.deepEqual(plan.ayar.kapali, ['evre']);
  assert.deepEqual(log, { [T - 22]: { p: 2, m: 2, d: ['Gergin'], t: ['ok'], o: { a: 3 } } });
});
test('silince kayıtlar gider, ekran kilidi durur', () => {
  const { store, m } = memory({ [LOCK]: 'k', [BACKUP_DAY]: '1', 'bozuk-plan': 'x' });
  saveData(store, null, demoData(T));
  eraseData(store);
  assert.deepEqual([...m.keys()], [LOCK]);
});
test('yedek: tıklanabilir örneğin dosyaları da okunur', () => {
  const log = { [iso(T - 3)]: { f: 2, p: 3 }, [iso(T)]: { m: 'uzgun', n: 'not' } };
  const one = decodeBackup(JSON.stringify({ surum: 1, log, haric: [iso(T - 3)], hap: [iso(T - 1)], tipik: 28, bel: ['Kendi'], ayar: { hap: true, hapAd: 'Demir', hapSaat: '08:30', tema: 'dark', renk: 'mor', kapali: { evre: 1 } } }), T);
  assert.deepEqual(one.log[T], { m: 2, d: ['Üzgün'], n: 'not' });
  assert.deepEqual(one.log[T - 1], { t: ['ilac1'] });
  assert.deepEqual(one.plan.ilac, [{ id: 'ilac1', ad: 'Demir', saat: 510, hat: true }]);
  assert.deepEqual([one.plan.ayar.tema, one.plan.ayar.renk, one.plan.ayar.kapali, one.plan.haric], ['koyu', 'mor', ['evre'], [T - 3]]);
  const two = decodeBackup(JSON.stringify({ surum: 2, log, geb: { dt: iso(T + 100), ac: iso(T), kont: { 0: 1 }, ran: [{ n: iso(T + 5), ad: 'R' }], liste: [{ ad: 'L', ok: true }] }, gebs: [] }), T);
  assert.deepEqual(two.plan.geb, { dt: T + 100, ac: T, kont: [0], ran: [{ n: T + 5, ad: 'R' }], liste: [{ ad: 'L', ok: true }] });
});
test('yedek: yabancı ya da bozuk dosya reddedilir', () => {
  const good = JSON.parse(encodeBackup(demoData(T, true), T));
  for (const bad of ['', 'x', 'null', '[]', '{}', '{"surum":3}', JSON.stringify({ ...good, uygulama: 'baska' }), JSON.stringify({ ...good, surum: 9 }),
    JSON.stringify({ ...good, gunler: { '2026-02-31': { f: 1 } } }), JSON.stringify({ ...good, gunler: { [iso(T + 2)]: { f: 1 } } }),
    JSON.stringify({ ...good, gunler: [] }), JSON.stringify({ ...good, plan: { ...good.plan, geb: { dt: 'x' } } }), JSON.stringify({ ...good, plan: { ...good.plan, geb: { dt: iso(T + 400) } } })])
    assert.throws(() => decodeBackup(bad, T), bad.slice(0, 60));
});
test('listeler: aynı ad iki kez girmez, sınırda durur, kaldırınca eski kayıt kalır', () => {
  let d: Data = { plan: emptyPlan(), log: {} };
  d = A.addName(d, 'bel', ' baş AĞRISI ', T) as Data;
  assert.equal(d.plan.bel.length, SYMPTOMS.length);
  assert.deepEqual(d.log[T]!.x, ['Baş ağrısı']);
  d = A.addName(d, 'bel', 'Baş ağrısı', T) as Data;
  assert.deepEqual(d.log[T]!.x, ['Baş ağrısı']);
  assert.equal(A.addName(d, 'duy', '  '), 'Önce bir ad yaz.');
  for (let i = 0; d.plan.etk.length < 30; i++) d = A.addName(d, 'etk', `e${i}`) as Data;
  assert.match(A.addName(d, 'etk', 'taşan') as string, /dolu/);
  d = A.removeName(d, 'bel', 'Baş ağrısı');
  assert.deepEqual([d.plan.bel.length, d.log[T]!.x], [SYMPTOMS.length - 1, ['Baş ağrısı']]);
});
test('ilaç ve takip: işaretle, geri al, kaldırınca günlerden de çıkar', () => {
  let d: Data = { plan: emptyPlan(), log: {} };
  d = A.saveTracker(A.saveMed(d, { id: 'a', ad: 'Demir', saat: 480, hat: true }), { id: 's', ad: 'Su', tur: 'sayi' });
  d = A.setTracked(A.toggleTaken(d, T, 'a'), T, 's', 0);
  assert.deepEqual(d.log[T], { t: ['a'], o: { s: 0 } });
  assert.deepEqual(A.removeTracker(A.removeMed(d, 'a'), 's').log, {});
  assert.deepEqual(A.setTracked(A.toggleTaken(d, T, 'a'), T, 's', null).log, {});
});
test('ilk ekran: verilen süre kadar gün, gelecek yazılmaz', () => {
  const d = A.begin({ plan: emptyPlan(), log: {} }, T, T - 2, 5, 28);
  assert.deepEqual(Object.keys(d.log).map(Number), [T - 2, T - 1, T]);
  assert.deepEqual([d.plan.tipik, d.plan.basladi], [28, true]);
});
