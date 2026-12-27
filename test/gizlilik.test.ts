import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeBackup, encodeBackup } from '../src/core/codec';
import { demoData } from '../src/core/demo';
import { afterRight, afterWrong, decodeLock, encodeLock, noLock, shouldLock, waitLeft, waitText } from '../src/core/lock';
import { ROUNDS, unwrap, wrap } from '../src/core/secret';
import { seal, unseal } from '../src/platform/cipher.web';
import { dayOf } from '../src/core/date';

const T = dayOf(2026, 11, 27);

test('şifreli yedek aynı kaydı geri verir, yanlış şifre açmaz', async () => {
  const text = encodeBackup(demoData(T, false), T);
  const file = wrap(await seal(text, 'uzun şifre ığü'));
  assert.deepEqual(Object.keys(JSON.parse(file)).sort(), ['iv', 'sifreli', 'tur', 'tuz', 'uygulama', 'veri'], 'dosyada okunur kayıt yok');
  const s = unwrap(file)!;
  assert.equal(s.tur, ROUNDS);
  assert.equal(await unseal(s, 'uzun şifre igu'), null);
  assert.deepEqual(decodeBackup((await unseal(s, 'uzun şifre ığü'))!, T), decodeBackup(text, T));
  const broken = { ...s, veri: `${s.veri.slice(0, 40)}${s.veri[40] === 'A' ? 'B' : 'A'}${s.veri.slice(41)}` };
  assert.equal(await unseal(broken, 'uzun şifre ığü'), null);
});
test('şifresiz ya da bozuk dosya şifreli sanılmaz', () => {
  assert.equal(unwrap(encodeBackup(demoData(T, false), T)), null);
  assert.equal(unwrap(''), null);
  assert.equal(unwrap('null'), null);
  assert.equal(unwrap(wrap({ tuz: 'a', iv: 'b', veri: 'c', tur: 1e12 })), null);
});
test('kilit: beşinci yanlıştan sonra bekletir, doğruda sıfırlanır', () => {
  let l = { ...noLock(), tuz: 'a', ozet: 'b' };
  for (let i = 0; i < 4; i++) l = afterWrong(l, 1000);
  assert.equal(waitLeft(l, 1000), 0);
  l = afterWrong(l, 1000);
  assert.equal(waitLeft(l, 1000), 30);
  assert.equal(waitLeft(l, 31_000), 0);
  for (let i = 0; i < 9; i++) l = afterWrong(l, 1000);
  assert.equal(waitLeft(l, 1000), 900);
  assert.equal(waitLeft(l, -1e12), 900, 'saat geri alınsa da bekleme uzamaz');
  assert.equal(waitText(90), '2 dakika');
  assert.equal(waitLeft(afterRight(l), 1000), 0);
});
test('kilit gecikmesi ve bozuk kayıt', () => {
  const l = { ...noLock(), tuz: 'a', ozet: 'b', sure: 5 };
  assert.equal(shouldLock(l, 299_000), false);
  assert.equal(shouldLock(l, 300_000), true);
  assert.equal(shouldLock(l, -1), true);
  assert.equal(shouldLock(noLock(), 1e9), false);
  assert.deepEqual(decodeLock(encodeLock(l)), l);
  assert.deepEqual(decodeLock('{bozuk'), noLock());
  assert.equal(decodeLock('{"tuz":"a","ozet":"b","sure":7}').sure, 0);
});
