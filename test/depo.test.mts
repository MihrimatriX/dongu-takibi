import './sahte.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { today } from '../src/core/date';
import { loadData } from '../src/core/save';

const store = await import('../src/store');
/* Bellekteki telefon kaydı; `sahte.mts` ile aynı kutu. */
const phone = globalThis as unknown as { kutu: Map<string, string>; dolu?: boolean };
const box = phone.kutu;
const fill = (x: boolean) => { phone.dolu = x; };
const storage = { get: (k: string) => box.get(k) ?? null, set: (k: string, v: string) => void box.set(k, v), remove: (k: string) => void box.delete(k), keys: () => [...box.keys()], atomic: (f: () => void) => f() };
const T = today();
const saved = () => loadData(storage).data;
const s = () => store.getState();

test('ilk açılışta yapılan kayıt telefona yazılır ve geri okunur', () => {
  assert.equal(s().data.plan.basladi, false);
  store.edit((d) => A.begin(d, T, T - 40, A.FIRST_BLEED, 30), { say: 'Tamam', view: 'bugun' });
  store.edit((d) => A.setAsk(d, T, 'm', 4));
  assert.equal(s().data.plan.basladi, true);
  assert.deepEqual(saved(), s().data);
});
test('geri al yalnız araya başka kayıt girmediyse eski haline döner', () => {
  const before = s().data;
  store.edit((d) => A.setNote(d, T, 'bir'), { say: 'Yazıldı', undo: true });
  s().toast!.undo!();
  assert.deepEqual(s().data, before);
  store.edit((d) => A.setNote(d, T, 'iki'), { say: 'Yazıldı', undo: true });
  const undo = s().toast!.undo!;
  store.edit((d) => A.setAsk(d, T, 'p', 1));
  undo();
  assert.equal(s().data.log[T]?.n, 'iki');
  assert.deepEqual(saved(), s().data);
});
test('örnek kayıtlara bakarken gerçek kayıt değişmez, widget yine gerçeğe yazar', () => {
  const real = saved();
  store.startDemo(false);
  store.edit((d) => A.setNote(d, T, 'örnek'));
  assert.deepEqual(saved(), real);
  assert.equal(store.realCalc().data, store.realCalc().data);
  assert.notDeepEqual(store.realCalc().data, s().data);
  store.editReal((d) => A.setAsk(d, T, 'm', 2));
  assert.equal(saved().log[T]?.m, 2);
  assert.equal(s().data.log[T]?.n, 'örnek');
  store.endDemo();
  assert.equal(s().data.log[T]?.m, 2);
  assert.notEqual(s().data.log[T]?.n, 'örnek');
});
test('yer kalmadıysa ekrandaki kayıt da değişmez ve söylenir', () => {
  const before = s().data;
  fill(true);
  store.edit((d) => A.setNote(d, T, 'sığmaz'), { say: 'Yazıldı' });
  fill(false);
  assert.equal(s().data, before);
  assert.match(s().toast!.text, /Kaydedilemedi/);
});
test('şifre: kurulur, yanlışta açılmaz, kapatılınca iz kalmaz', async () => {
  await store.setPin('4821');
  assert.ok(![...box.values()].some((v) => v.includes('4821')), 'şifre açık yazılmaz');
  assert.equal(await store.checkPin('0000'), false);
  assert.equal(s().lock.yanlis, 1);
  assert.equal(await store.checkPin('4821'), true);
  assert.equal(s().lock.yanlis, 0);
  store.onLeave();
  assert.equal(s().locked, true);
  store.unlock();
  store.changeLock({ sure: 5 });
  store.onLeave();
  store.onReturn();
  assert.equal(s().locked, false, 'beş dakika dolmadan dönünce kilitlenmez');
  store.removePin();
  store.onLeave();
  assert.equal(s().locked, false);
});
test('dosya seçici açıkken arkada kalmak kilitlemez', async () => {
  await store.setPin('1111');
  store.changeLock({ sure: 0 });
  await store.hold(async () => { store.onLeave(); store.onReturn(); });
  assert.equal(s().locked, false);
});
test('geri yükleme ve her şeyi silme', () => {
  const old = s().data;
  store.restore(A.setNote(old, T, 'yedekten'));
  assert.equal(saved().log[T]?.n, 'yedekten');
  s().toast!.undo!();
  assert.deepEqual(s().data, old);
  store.eraseAll();
  assert.equal(s().data.plan.basladi, false);
  assert.deepEqual(s().data.log, {});
  assert.equal(s().lock.ozet, '');
  assert.deepEqual([...box.keys()], [], 'telefonda hiçbir anahtar kalmaz');
  assert.equal(saved().plan.basladi, false);
});
test('widget adresleri', () => {
  store.openLink('dongutakibi://duygu');
  assert.equal(s().sheet, null, 'başlamadan pencere açılmaz');
  store.edit((d) => A.begin(d, T, T - 5, A.FIRST_BLEED, 0));
  store.openLink('dongutakibi://duygu');
  assert.deepEqual(s().sheet, { kind: 'mood', n: T });
  store.openLink('dongutakibi://takvim/');
  assert.equal(s().view, 'takvim');
  store.openLink('https://ornek.com/duygu');
  assert.equal(s().view, 'takvim');
});
