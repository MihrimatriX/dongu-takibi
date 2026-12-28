import './sahte.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { autoName, decodeAuto, isDue, prefixOf, type Auto } from '../src/core/auto';
import { decodeBackup } from '../src/core/codec';
import { today } from '../src/core/date';
import { unwrap } from '../src/core/secret';
import { unseal } from '../src/platform/cipher.web';

const store = await import('../src/store');
const auto = await import('../src/auto');
const back = await import('../src/background');
/* `sahte.mts` içindeki bellekteki telefon ve klasörler. */
const phone = globalThis as unknown as { kutu: Map<string, string>; klasorler: Map<string, Map<string, string>>; birakilan: string[]; bozukKlasor?: string };
const T = today();
const folder = (uri: string) => ({ uri, ad: uri, telefonda: true });
const files = (uri: string) => [...(phone.klasorler.get(uri) ?? [])];
const setting = () => store.getState().auto!;

test('sırası: hiç alınmadıysa, süresi dolduysa, alınamadıysa ya da saat geri alındıysa', () => {
  const a: Auto = { ...folder('x'), gun: 7, tuz: 'ab/+Cd12', anahtar: '', tur: 1, son: T - 6, hata: false };
  assert.equal(isDue(a, T), false);
  assert.equal(isDue({ ...a, son: T - 7 }, T), true);
  assert.equal(isDue({ ...a, son: T - 7 }, T, 1), false);
  assert.equal(isDue({ ...a, son: T - 8 }, T, 1), true);
  assert.equal(isDue({ ...a, hata: true }, T), true);
  assert.equal(isDue({ ...a, son: null }, T), true);
  assert.equal(isDue({ ...a, son: T + 3 }, T), true);
  assert.match(autoName(a, T), /^nar-otomatik-abcd-\d{4}-\d\d-\d\d\.json$/);
  assert.deepEqual(decodeAuto(JSON.stringify(a)), a);
  for (const x of [null, '', '{bozuk', 'null', '{}', '{"uri":1}']) assert.equal(decodeAuto(x), null);
});
test('açılınca ilki hemen alınır, dosya yazılan şifreyle açılır, şifre telefonda durmaz', async () => {
  store.edit((d) => A.begin(d, T, T - 40, A.FIRST_BLEED, 30));
  assert.equal(await auto.startAuto('gizli söz 1', 7, folder('bir')), true);
  const [[name, text]] = files('bir') as [[string, string]];
  assert.equal(name, autoName(setting(), T));
  assert.deepEqual(decodeBackup((await unseal(unwrap(text)!, 'gizli söz 1'))!, T), store.getState().data);
  assert.equal(await unseal(unwrap(text)!, 'gizli söz 2'), null);
  assert.ok(![...phone.kutu.values()].some((v) => v.includes('gizli söz')));
  assert.ok(!text.includes(setting().anahtar), 'anahtar dosyaya girmez');
});
test('sırası gelmeden yazmaz, gelince o günkü kaydı yazar', async () => {
  phone.klasorler.clear();
  await auto.backupIfDue();
  assert.deepEqual(files('bir'), []);
  store.setAuto({ ...setting(), son: T - 7 });
  store.edit((d) => A.setNote(d, T, 'son hali'));
  await auto.backupIfDue();
  assert.equal(decodeBackup((await unseal(unwrap(files('bir')[0]![1])!, 'gizli söz 1'))!, T).log[T]?.n, 'son hali');
  assert.equal(setting().son, T);
});
test('örnek kayıtlara bakarken gerçek kaydın yedeği alınır', async () => {
  phone.klasorler.clear();
  store.startDemo(false);
  await auto.backupNow();
  store.endDemo();
  assert.deepEqual(decodeBackup((await unseal(unwrap(files('bir')[0]![1])!, 'gizli söz 1'))!, T), store.getState().data);
});
test('yazılamazsa söylenir, düzelince kendiliğinden toparlar', async () => {
  phone.bozukKlasor = 'bir';
  assert.equal(await auto.backupNow(), false);
  assert.deepEqual([setting().hata, setting().son], [true, T]);
  delete phone.bozukKlasor;
  await auto.backupIfDue();
  assert.equal(setting().hata, false);
});
test('yeni klasör yazılamıyorsa eskisi kalır, yazılıyorsa eskisinin izni bırakılır', async () => {
  phone.bozukKlasor = 'iki';
  assert.equal(await auto.moveAuto(folder('iki')), false);
  assert.equal(setting().uri, 'bir');
  delete phone.bozukKlasor;
  phone.birakilan.length = 0;
  assert.equal(await auto.moveAuto(folder('iki')), true);
  assert.equal(setting().uri, 'iki');
  assert.deepEqual(phone.birakilan, ['bir']);
  assert.equal(files('iki').length, 1);
  assert.equal(await auto.moveAuto(folder('iki')), true);
  assert.deepEqual(phone.birakilan, ['bir'], 'aynı klasör seçilince izni durur');
});
test('yazarken kapatılırsa ayar geri gelmez; ilki yazılamazsa hiç açılmaz', async () => {
  const run = auto.backupNow();
  auto.stopAuto();
  await run;
  assert.equal(store.getState().auto, null);
  assert.ok(!phone.kutu.has('oto'));
  phone.bozukKlasor = 'uc';
  assert.equal(await auto.startAuto('gizli söz 1', 1, folder('uc')), false);
  assert.equal(store.getState().auto, null);
  assert.equal(phone.birakilan.at(-1), 'uc');
  delete phone.bozukKlasor;
});
test('iki kurulum aynı klasörde birbirinin dosyasına dokunmaz', async () => {
  phone.klasorler.clear();
  await auto.startAuto('gizli söz 1', 7, folder('ortak'));
  const first = prefixOf(setting());
  auto.stopAuto();
  await auto.startAuto('gizli söz 1', 7, folder('ortak'));
  assert.notEqual(prefixOf(setting()), first);
  assert.equal(files('ortak').length, 2);
});
test('bildirimdeki yüz: sorulan güne yazar, ikinci dokunuş silmez, geçersizi yazmaz', () => {
  store.edit((d) => A.setSettings(A.setDay(d, T, { m: undefined }), { gizli: false }));
  assert.deepEqual(back.recordMood(T, 4), { title: 'Kaydedildi', body: 'Bugün: iyi', ok: true });
  assert.equal(back.recordMood(T, 4).ok, true);
  assert.equal(store.getState().data.log[T]?.m, 4);
  assert.match(back.recordMood(T - 1, 2).body, /: kötü$/);
  assert.equal(store.getState().data.log[T - 1]?.m, 2);
  store.setSettings({ gizli: true });
  assert.equal(back.recordMood(T, 5).body, '');
  for (const [n, m] of [[T + 1, 3], [T, 0], [T, 6], [T, 2.5]] as const) assert.equal(back.recordMood(n, m).ok, false);
  assert.equal(store.getState().data.log[T]?.m, 5);
});
test('bildirimdeki yüz örneğe bakarken gerçeğe yazar; yer yoksa kaydedildi demez', () => {
  store.startDemo(false);
  assert.equal(back.recordMood(T, 1).ok, true);
  store.endDemo();
  assert.equal(store.getState().data.log[T]?.m, 1);
  const full = globalThis as { dolu?: boolean };
  full.dolu = true;
  assert.equal(back.recordMood(T, 3).ok, false);
  full.dolu = false;
  assert.equal(store.getState().data.log[T]?.m, 1);
});
test('her şeyi silmek otomatik yedeği de kapatır, klasörün iznini bırakır', () => {
  store.eraseAll();
  assert.equal(store.getState().auto, null);
  assert.deepEqual([...phone.kutu.keys()], []);
  assert.equal(phone.birakilan.at(-1), 'ortak');
  assert.equal(back.recordMood(T, 4).ok, false, 'başlanmamış kayda yazılmaz');
});
