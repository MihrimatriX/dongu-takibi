import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { numReport } from '../src/core/analysis';
import { createCalc } from '../src/core/calc';
import { decodeBackup, decodePlan, encodeBackup, encodePlan } from '../src/core/codec';
import { demoData } from '../src/core/demo';
import { doctorReport, reportText } from '../src/core/doctor';
import { grow } from '../src/core/grow';
import { ARTICLES, articleOf, articleText, GUIDE_GROUPS, searchGuide, TIPS, tipsFor } from '../src/core/guide';
import { ICONS } from '../src/core/icons';
import { checksOf, dayParts, habitOf, journalOf, quickSymptoms, sameDay, symptomRows, versusLast } from '../src/core/insight';
import { CARDS, emptyPlan, HIDEABLE, NEW_SYMPTOMS, NUM_IDS, NUMS, SYMPTOM_GROUPS, SYMPTOMS, SYMPTOMS_PREGNANT } from '../src/core/lists';
import { narXml } from '../src/core/logo';
import type { Data } from '../src/core/types';
import { T, withCycles } from './ortak';

const at = (d: Data) => createCalc(d, T).cycle;
const check = (d: Data, id: string) => checksOf(at(d), d).find((x) => x.id === id);

test('karne: olağan döngü iyi, uzun döngü ve uzun regl danışmaya değer', () => {
  const good = withCycles([28, 29, 28], 10);
  assert.deepEqual([check(good, 'uzunluk')?.state, check(good, 'sure')?.state, check(good, 'fark')?.value], ['iyi', 'iyi', '1 gün']);
  assert.equal(check(withCycles([42, 43, 42], 10), 'uzunluk')?.state, 'bak');
  assert.equal(check(withCycles([28, 28, 28], 10, 9), 'sure')?.state, 'bak');
  assert.equal(check(withCycles([28, 28, 28], 40), 'gec')?.state, 'bak');
  assert.equal(check(A.setSettings(withCycles([42, 43, 42], 10), { hormon: true }), 'uzunluk'), undefined);
  assert.equal(check(withCycles([], 12), 'sure'), undefined);
  assert.deepEqual(checksOf(at(demoData(T, true)), demoData(T, true)), []);
  assert.deepEqual(checksOf(at({ plan: emptyPlan(), log: {} }), { plan: emptyPlan(), log: {} }), []);
});
test('karne: ara kanama ve şiddetli ağrı sayılır, reglin hemen yanındaki leke sayılmaz', () => {
  const d = withCycles([28, 28, 28], 14);
  assert.equal(check(A.setDay(d, T - 8, { f: 's' }), 'ara'), undefined);
  assert.equal(check(A.setDay(d, T - 3, { f: 's' }), 'ara')?.value, '1 gün');
  const hurt = [13, 12, 11].reduce((x, i) => A.setAsk(x, T - i, 'p', 3), d);
  assert.deepEqual([check(hurt, 'agri')?.value, check(hurt, 'agri')?.state], ['3 gün', 'bak']);
});
test('kayıt düzeni: bugün yazılmadıysa seri sürer, bir gün atlanınca kopar', () => {
  const log = Object.fromEntries([1, 2, 3, 5, 6, 7, 8].map((i) => [T - i, { p: 0 as const }]));
  const h = habitOf(log, T);
  assert.deepEqual([h.streak, h.best, h.total, h.month, h.days.length], [3, 4, 7, 7, 28]);
  assert.equal(habitOf({ ...log, [T]: { p: 0 } }, T).streak, 4);
  assert.equal(habitOf({}, T).streak, 0);
  assert.equal(habitOf({ [T - 2]: { p: 0 } }, T).streak, 0);
});
test('günlük: yeniden eskiye, belirti ve notta büyük küçük harfe bakmadan arar', () => {
  const log = { [T]: { n: 'İyi uyudum' }, [T - 1]: { x: ['Kramp'], p: 2 as const }, [T - 2]: { t: ['demir'] }, [T - 3]: { u: 7.5 } };
  assert.deepEqual(journalOf(log, T).map((x) => x.n), [T, T - 1, T - 3]);
  assert.deepEqual(journalOf(log, T, ' KRAMP').map((x) => x.n), [T - 1]);
  assert.deepEqual(journalOf(log, T, 'iyi').map((x) => x.n), [T]);
  assert.deepEqual(dayParts(log[T - 3]!), ['Uyku: 7,5 saat']);
  assert.deepEqual(journalOf(log, T, 'yok böyle bir şey'), []);
});
test('önceki döngülerin aynı günü ve iki döngünün karşılaştırması', () => {
  let d = withCycles([28, 28], 9);
  d = A.setAsk(A.setAsk(d, T - 28, 'p', 1), T, 'p', 0);
  assert.deepEqual(sameDay(at(d), d.log).map((x) => x.n), [T - 28]);
  const v = versusLast(at(d), d.log)!;
  assert.equal(v.days, 10);
  assert.deepEqual(v.rows.find((r) => r.title === 'Ağrılı gün'), { title: 'Ağrılı gün', unit: 'gün', now: 0, then: 1 });
  assert.equal(versusLast(at(withCycles([], 9)), withCycles([], 9).log), null);
});
test('belirtiler: evre oranları 0 ile 1 arasında, hazır liste tekrarsız ve listeden', () => {
  const d = demoData(T);
  const rows = symptomRows(at(d), d);
  assert.ok(rows.length > 2 && rows.every((r) => r.count > 0 && (!r.phases || Object.values(r.phases).every((x) => x >= 0 && x <= 1))));
  const quick = quickSymptoms(d, d.plan.bel, T);
  assert.equal(new Set(quick).size, quick.length);
  assert.ok(quick.every((x) => d.plan.bel.includes(x)));
  const names = SYMPTOM_GROUPS.flatMap((g) => g.names);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual([...SYMPTOMS, ...SYMPTOMS_PREGNANT].filter((x) => !names.includes(x)), []);
});
test('ölçüler: son değerden başlar, sınırda durur, su sıfırlanınca silinir, yedekten aynen döner', () => {
  let d: Data = { plan: emptyPlan(), log: {} };
  d = A.setNum(d, T - 5, 'w', 61.25);
  d = A.stepNum(d, T, 'w', 1);
  assert.equal(d.log[T]!.w, d.log[T - 5]!.w);
  d = A.stepNum(d, T, 'w', 1);
  assert.equal(d.log[T]!.w, Number((d.log[T - 5]!.w! + 0.1).toFixed(1)));
  assert.equal(A.setNum(d, T, 'u', 99).log[T]!.u, NUMS.u.max);
  assert.equal(A.stepNum(A.stepNum(d, T, 's', 1), T, 's', -1).log[T]!.s, undefined);
  d = A.setAsk(A.setAsk(A.setNum(d, T, 'b', 36.55), T, 'a', 'akici'), T, 'c', 'korun');
  assert.deepEqual(decodeBackup(encodeBackup(d, T), T).log, d.log);
  assert.equal(numReport(d.log, 'w', T)!.count, 2);
  assert.equal(numReport(d.log, 's', T), null);
});
test('ölçüler: dosyadaki saçma değerler alınmaz', () => {
  const file = JSON.parse(encodeBackup(demoData(T), T));
  const day = Object.keys(file.gunler)[0]!;
  file.gunler[day] = { u: -3, s: 'çok', w: 9e9, b: null, a: 'zz', c: 1, p: 1 };
  assert.deepEqual(Object.values(decodeBackup(JSON.stringify(file), T).log).filter((g) => Object.keys(g).length === 1 && g.p === 1).length > 0, true);
});
test('eski sürümden geçiş: yeni belirtiler bir kez eklenir, kaldırılan geri gelmez, kartların sırası durur', () => {
  const old = { ...encodePlan(emptyPlan()), v: undefined, bel: ['Baş ağrısı', 'kramp', 'Benimki'], ayar: { sira: ['takip', 'nasil', 'yakin', 'ilac', 'hafta', 'sira'], kapali: ['ilac'] } };
  const first = decodePlan(old);
  assert.deepEqual(first.bel, ['Baş ağrısı', 'kramp', 'Benimki', ...NEW_SYMPTOMS.filter((x) => x !== 'Kramp')]);
  assert.deepEqual(first.ayar.sira, ['takip', 'nasil', 'olcu', 'yakin', 'gecen', 'ilac', 'hafta', 'sira', 'oneri']);
  assert.deepEqual(first.ayar.kapali, ['ilac']);
  const less = A.removeName({ plan: first, log: {} }, 'bel', 'Ödem').plan;
  assert.equal(decodePlan(JSON.parse(JSON.stringify(encodePlan(less)))).bel.includes('Ödem'), false);
  assert.equal(new Set(HIDEABLE).size, HIDEABLE.length);
  assert.equal(CARDS.length, 9);
});
test('rehber: her bağ bir yazıya çıkar, her yazı okunur ve bulunur', () => {
  assert.equal(new Set(ARTICLES.map((a) => a.id)).size, ARTICLES.length);
  const groups = GUIDE_GROUPS.map((g) => g[0]);
  for (const a of ARTICLES) {
    assert.ok(groups.includes(a.group) && a.parts.length > 0 && a.icon in ICONS, a.id);
    assert.ok((a.see ?? []).every((x) => articleOf(x) && x !== a.id), a.id);
    assert.doesNotMatch(articleText(a), /undefined|—|  /, a.id);
    assert.ok(searchGuide(a.title).includes(a), a.title);
  }
  assert.ok(groups.every((g) => ARTICLES.some((a) => a.group === g)));
  for (const t of Object.values(TIPS).flat()) assert.ok(articleOf(t.article) && t.icon in ICONS, t.title);
  for (const x of ['uzunluk', 'sure', 'fark', 'gec']) assert.ok(articleOf(check(withCycles([28, 28, 28], 40), x)?.article ?? 'dongu'), x);
  assert.deepEqual(searchGuide('zzzz'), []);
});
test('öneriler: her gün, her durumda, aynı yazıya iki kez çıkmadan', () => {
  for (const where of [...Object.keys(TIPS), null] as (keyof typeof TIPS | null)[]) {
    for (let i = 0; i < 30; i++) {
      const l = tipsFor(T + i, where);
      assert.ok(l.length >= (where === 'geb' ? 2 : 3) && new Set(l.map((x) => x.article)).size === l.length, `${where} ${i}`);
    }
  }
});
test('doktor özeti: yeni alanlar yazılır, eksik değer sızmaz', () => {
  for (const d of [demoData(T), demoData(T, true), withCycles([], 3)]) assert.doesNotMatch(reportText(doctorReport(createCalc(d, T))), /undefined|NaN|null/);
  assert.match(reportText(doctorReport(createCalc(demoData(T), T))), /Uyku/);
});
test('ad ve simge: her yerde Nar, uygulamanın kimliği eski yedekler için aynı', () => {
  const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
  assert.deepEqual([app.name, app.android.package, app.scheme], ['Nar', 'app.dongutakibi', 'dongutakibi']);
  assert.equal(app.version, JSON.parse(readFileSync('package.json', 'utf8')).version);
  assert.equal(JSON.parse(encodeBackup(demoData(T), T)).uygulama, 'dongu-takibi');
  for (const f of [app.icon, app.android.adaptiveIcon.foregroundImage, app.android.adaptiveIcon.monochromeImage, app.web.favicon]) assert.ok(existsSync(f), f);
  assert.doesNotMatch(narXml('#fff', '#000', '#888'), /undefined|NaN/);
  assert.ok(NUM_IDS.every((k) => NUMS[k].icon in ICONS));
});

test('yazı boyutu: normalde değişmez, üst sınırı geçmez, başlık düz yazı kadar punto alır', () => {
  for (const size of [12.5, 17, 23, 32]) assert.equal(grow(size, 1, 1.5), 1);
  assert.equal(17 * grow(17, 2, 1.5), 25.5);
  assert.equal(32 * grow(32, 2, 1.5), 40.5);
  assert.equal(grow(13, 2, 1), 1);
  assert.ok(grow(17, 0.85, 1.5) < 1);
});
