import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { createCalc } from '../src/core/calc';
import { momentOf, today } from '../src/core/date';
import { demoData } from '../src/core/demo';
import { doctorReport, reportHtml, reportText } from '../src/core/doctor';
import { emptyPlan } from '../src/core/lists';
import { hasReminders, planReminders } from '../src/core/reminders';
import type { Data, Settings } from '../src/core/types';
import { widgetMeds, widgetMonth, widgetMood, widgetRing, widgetWeek } from '../src/core/widget';
import { T } from './ortak';

const now = momentOf(T, 12 * 60);
const quiet: Partial<Settings> = { regl: false, uyari: false, ran: false, ruh: false, gizli: false };
const noMeds = (d: Data) => A.withPlan(d, { ilac: [] });
const plan = (d: Data, s: Partial<Settings>, limit = 200) => planReminders(createCalc(A.setSettings(d, { ...quiet, ...s }), T), now, limit);

test('regl hatırlatması seçilen gün kadar önce, seçilen saatte', () => {
  const r = plan(noMeds(demoData(T)), { regl: true, gun: 3, saat: 9 * 60 });
  assert.equal(r.length, 3);
  assert.equal(today(r[0]!.at), T + 3);
  assert.equal(r[0]!.at.getHours(), 9);
  assert.deepEqual([r[0]!.title, r[0]!.body], ['Reglin yaklaşıyor', 'Yaklaşık 3 gün kaldı.']);
});
test('konu gizliyse hiçbir bildirimde konu geçmez', () => {
  for (const d of [demoData(T), demoData(T, true)]) {
    const r = plan(d, { regl: true, uyari: true, ran: true, ruh: true, gizli: true });
    assert.ok(r.length > 30);
    assert.ok(r.every((x) => x.title === 'Bir hatırlatman var' && x.body === 'Görmek için aç.'));
    assert.ok(plan(d, { ruh: true, gizli: true, gizliMetin: 'Çiçekleri sula' }).every((x) => x.title === 'Çiçekleri sula'));
  }
});
test('alınan ilaç için bugün susar, yarın yine gelir; aynı dakikadakiler birleşir', () => {
  const d = demoData(T);
  assert.equal(today(plan(d, {})[0]!.at), T);
  assert.equal(today(plan(A.toggleTaken(d, T, 'demo1'), {})[0]!.at), T + 1);
  const two = plan(A.saveMed(d, { id: 'b', ad: 'Demir', saat: 21 * 60, hat: true }), {});
  assert.deepEqual([two[0]!.title, two[0]!.body], ['2 hatırlatman var', 'Vitamin, Demir']);
});
test('sınır dolunca seyrek olanlar kalır, sıra zamana göre', () => {
  const r = plan(demoData(T), { regl: true, ruh: true }, 10);
  assert.equal(r.length, 10);
  assert.equal(r.filter((x) => x.title === 'Reglin yaklaşıyor').length, 3);
  assert.ok(r.every((x, i) => !i || x.at >= r[i - 1]!.at));
  assert.ok(r.every((x) => x.at > now));
});
test('hamilelikte regl bildirimi yok, randevu bir gün önce ve o sabah', () => {
  const r = plan(noMeds(demoData(T, true)), { regl: true, uyari: true, ran: true, saat: 600 });
  assert.deepEqual(r.map((x) => [x.title, x.body, today(x.at)]), [['Randevun yarın', 'Doktor randevusu', T + 8], ['Randevun bugün', 'Doktor randevusu', T + 9]]);
});
test('akşam eklenen yarınki randevu da haber verir', () => {
  const d = A.addVisit(A.openPregnancy({ plan: emptyPlan(), log: {} }, T + 200, T), { n: T + 1, ad: 'Ultrason' }, T);
  assert.ok(typeof d !== 'string');
  const r = planReminders(createCalc(A.setSettings(d, { gizli: false }), T), momentOf(T, 22 * 60));
  assert.deepEqual(r.map((x) => [x.title, x.at.getHours()]), [['Randevun bugün', 8]]);
});
test('açık hatırlatma var mı', () => {
  const { plan: p } = demoData(T, true);
  const bare = { ...p, ilac: [], ayar: { ...p.ayar, ruh: false, regl: true, ran: true } };
  assert.equal(hasReminders(bare), true);
  assert.equal(hasReminders({ ...bare, geb: { ...bare.geb!, ran: [] } }), false);
  assert.equal(hasReminders({ ...bare, geb: null }), true);
  assert.equal(hasReminders({ ...bare, geb: null, ayar: { ...bare.ayar, regl: false, uyari: false } }), false);
});
test('ön uyarı iki gün önce', () => {
  const r = plan(noMeds(demoData(T)), { uyari: true });
  assert.ok(r.length >= 1);
  assert.match(r.map((x) => x.body).join(), /dolaylarında olabilir/);
});
test('widget: konu gizliyken regl sözü geçmez, açıkken geçer', () => {
  for (const d of [demoData(T), demoData(T, true), A.startPeriod(demoData(T), T), A.closePregnancy(demoData(T, true), T)]) {
    const c = createCalc(A.setSettings(d, { wgizli: true }), T);
    assert.doesNotMatch(JSON.stringify([widgetRing(c), widgetWeek(c).title, widgetMeds(c), widgetMood(c)]), /regl|hafta|Vitamin|Randevu|kontrol/i);
  }
  const open = createCalc(A.setSettings(demoData(T), { wgizli: false }), T);
  assert.deepEqual(widgetRing(open), { big: '6', small: 'regle kalan', words: false });
  assert.match(widgetWeek(open).title, /Regl/);
  assert.equal(widgetMeds(open).left, 1);
});
test('widget: hafta bugünle başlar, ay tam haftalardan oluşur', () => {
  const c = createCalc(demoData(T), T);
  const w = widgetWeek(c).days;
  assert.deepEqual([w.length, w[0]!.today, w[6]!.mark], [7, true, 'olur']);
  const m = widgetMonth(c);
  assert.ok(m.weeks.every((x) => x.length === 7));
  assert.equal(m.weeks.flat().filter(Boolean).length, 31);
});
test('doktor özeti: rakamlar kayıttan, kişinin yazdığı HTML sayfayı bozmaz', () => {
  const d = A.setDay(demoData(T), T, { x: ['<script>'] });
  const r = doctorReport(createCalc(d, T));
  const text = reportText(r);
  assert.match(text, /Ortalama döngü: 28,4 gün \(27–30\)/);
  assert.match(text, /tıbbi değerlendirme değildir/);
  assert.match(text, /41 gün, regl 6 gün \(ortalamaya katılmadı\)/);
  const html = reportHtml(r, '<b>');
  assert.doesNotMatch(html, /<script>|<p><b>|undefined|NaN/);
  assert.match(reportText(doctorReport(createCalc(demoData(T, true), T))), /24 hafta 3 gün/);
});
