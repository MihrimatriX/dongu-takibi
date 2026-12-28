import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import * as A from '../src/core/actions';
import { createCalc } from '../src/core/calc';
import { decodePlan, encodePlan } from '../src/core/codec';
import { momentOf } from '../src/core/date';
import { demoData } from '../src/core/demo';
import { faceXml, FACE_OPACITY } from '../src/core/face';
import { MOOD } from '../src/core/lists';
import { planReminders } from '../src/core/reminders';
import type { Settings } from '../src/core/types';
import { themeOf } from '../src/ui/palette';
import { T } from './ortak';

const now = momentOf(T, 12 * 60);
const base = A.withPlan(demoData(T), { ilac: [] });
const plan = (s: Partial<Settings>, d = base) =>
  planReminders(createCalc(A.setSettings(d, { regl: false, uyari: false, ran: false, ruh: true, gizli: false, hizli: true, ...s }), T), now, 200);
const RES = 'modules/bildirim/android/src/main/res';
const read = (p: string) => readFileSync(`${RES}/${p}`, 'utf8');

test('yüzler yalnız açıkken ve yalnız ruh halini soran bildirimde çıkar', () => {
  assert.ok(plan({ hizli: false }).every((r) => !('ask' in r)));
  const r = plan({ regl: true, saat: 9 * 60, ruhSaat: 21 * 60 });
  assert.ok(r.some((x) => x.ask === undefined) && r.some((x) => x.ask !== undefined));
  for (const x of r) assert.equal(x.ask === undefined, x.title !== 'Bugün nasılsın?');
});
test('dokunulan yüz sorunun sorulduğu güne yazılır', () => {
  const r = plan({ ruhSaat: 21 * 60 });
  assert.deepEqual(r.slice(0, 2).map((x) => x.ask), A.setSettings(base, {}).log[T]?.m ? [T + 1, T + 2] : [T, T + 1]);
  for (const x of r) assert.equal(momentOf(x.ask!, 21 * 60).getTime(), x.at.getTime());
});
test('aynı dakikadaki ilaçla birleşince de yüzler kalır, konu gizliyse yazı çıkmaz', () => {
  const d = A.withPlan(base, { ilac: [{ id: 'a', ad: 'Demir', saat: 21 * 60, hat: true }] });
  const both = plan({ ruhSaat: 21 * 60 }, d).find((x) => x.ask === T + 1)!;
  assert.deepEqual([both.title, both.body], ['2 hatırlatman var', 'Demir, Bugün nasılsın?']);
  for (const x of plan({ ruhSaat: 21 * 60, gizli: true }, d)) assert.deepEqual([x.title, x.body], ['Bir hatırlatman var', '']);
});
test('eski kayıtta yüzler yalnız konu zaten görünüyorsa kendiliğinden açılır', () => {
  const old = (gizli: boolean) => {
    const j = JSON.parse(JSON.stringify(encodePlan(A.setSettings(base, { gizli }).plan))) as { ayar: Record<string, unknown> };
    delete j.ayar.hizli;
    return decodePlan(j).ayar.hizli;
  };
  assert.equal(old(true), false);
  assert.equal(old(false), true);
  assert.equal(decodePlan(encodePlan(A.setSettings(base, { gizli: false, hizli: false }).plan)).ayar.hizli, false);
});
test('bildirimdeki yüzler uygulamadakiyle aynı çizim, aynı ad ve aynı renk', () => {
  const small = read('layout/nar_yuzler_kisa.xml');
  const big = read('layout/nar_yuzler_genis.xml');
  for (const [m, name] of MOOD) {
    const xml = read(`drawable/nar_yuz_${m}.xml`);
    const mouth = /<path d="([^"]+)"/.exec(faceXml(m, { acc: 'a', on: 'b', ink: 'c' }))![1]!;
    assert.ok(xml.includes(`android:pathData="${mouth}"`), name);
    assert.equal(Number(/fillAlpha="([^"]+)"/.exec(xml)![1]), FACE_OPACITY[m]);
    assert.ok(small.includes(`android:contentDescription="${name}"`) && big.includes(`android:text="${name}"`), name);
  }
  for (const [dir, dark] of [['values', false], ['values-night', true]] as const) {
    const xml = read(`${dir}/nar_renkler.xml`);
    const t = themeOf('gul', dark);
    assert.deepEqual([...xml.matchAll(/<color name="(\w+)">(#\w+)</g)].map((x) => [x[1], x[2]]), [['nar_yuz', t.acc], ['nar_yuz_ustu', t.on], ['nar_yazi', t.ink]]);
  }
});
test('güncellemeden sonra eski alarmlar silinir, yoksa hatırlatma iki kez gösterilir', () => {
  const m = readFileSync('modules/bildirim/android/src/main/AndroidManifest.xml', 'utf8');
  assert.match(m, /<receiver android:name="\.EskiAlarmlar"[^>]*>\s*<intent-filter>\s*<action android:name="android\.intent\.action\.MY_PACKAGE_REPLACED" \/>/);
  /* Alarmın kimliği expo'nunkiyle aynı kurulmazsa silinmez; kütüphane değiştirirse burası söyler. */
  const expo = readFileSync('node_modules/expo-notifications/android/src/main/java/expo/modules/notifications/service/NotificationsService.kt', 'utf8');
  assert.match(expo, /"expo-notifications:\/\/notifications\/"/);
  assert.match(expo, /appendPath\("scheduled"\)\s*\.appendPath\(identifier\)\s*\.appendPath\("trigger"\)/);
  assert.match(expo, /intent\.component\?\.className\?\.hashCode\(\)/);
});
