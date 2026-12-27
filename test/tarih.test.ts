import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayOf, fmtFull, fmtLong, fmtRange, fmtTime, fromIso, iso, momentOf, monthAt, parts, today, weekIndex } from '../src/core/date';

test('gün sayısı ve tarih birbirine döner, yüz yıl boyunca', () => {
  const a = dayOf(1990, 0, 1);
  const b = dayOf(2090, 0, 1);
  for (let n = a; n < b; n++) {
    assert.equal(fromIso(iso(n)), n);
    const p = parts(n);
    assert.equal(dayOf(p.y, p.m, p.d), n);
  }
});
test('bugün, telefonun saatine göre gece yarısında değişir; yaz saati geçişinde de', () => {
  for (const [y, m, d] of [[2026, 2, 29], [2026, 9, 25], [2026, 11, 31], [2028, 1, 29], [2026, 2, 8], [2026, 10, 1]] as const) {
    const n = dayOf(y, m, d);
    for (const h of [0, 1, 2, 3, 12, 23]) assert.equal(today(new Date(y, m, d, h, 30)), n, `${y}-${m + 1}-${d} ${h}`);
    const at = momentOf(n, 20 * 60 + 15);
    assert.deepEqual([at.getFullYear(), at.getMonth(), at.getDate(), at.getHours(), at.getMinutes()], [y, m, d, 20, 15]);
  }
});
test('olmayan tarih okunmaz', () => {
  for (const x of ['2026-02-30', '2026-13-01', '27.12.2026', '', null, 5, {}, '2026-1-1']) assert.equal(fromIso(x), null);
});
test('yazılışlar', () => {
  const n = dayOf(2026, 11, 27);
  assert.equal(fmtFull(n), '27 Aralık 2026');
  assert.equal(fmtLong(n), '27 Aralık Pazar');
  assert.equal(fmtRange(n, n + 2), '27–29 Aralık');
  assert.equal(fmtRange(n, n + 6), '27 Aralık – 2 Ocak');
  assert.equal(fmtTime(545), '09.05');
  assert.equal(weekIndex(n), 6);
});
test('ay ızgarası: hafta pazartesi başlar', () => {
  for (let i = -30; i <= 30; i++) {
    const m = monthAt(dayOf(2026, 11, 31), i);
    assert.equal(parts(m.first).d, 1);
    assert.equal(m.lead, weekIndex(m.first));
    assert.equal(parts(m.first + m.days).d, 1);
  }
  assert.equal(monthAt(dayOf(2026, 0, 31), 1).days, 28);
});
