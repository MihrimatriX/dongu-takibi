import type { Calc } from './calc';
import { numReport } from './analysis';
import { fmtDay, fmtFull, fmtRange } from './date';
import { NUM_IDS, NUMS } from './lists';
import { avgMood, countNames, ENOUGH, moodsIn } from './mood';
import { CHECKUPS, dayIn, startOf, weeksText } from './pregnancy';
import { decimal } from './text';

export type Section = { title: string; rows: [string, string][] };
export type Report = { title: string; sections: Section[]; end: string };

/** Doktora gösterilecek özet: yalnız kişinin yazdıkları, yorum yok. */
export function doctorReport(c: Calc): Report {
  const { data: { plan, log }, T, cycle } = c;
  const out: Section[] = [];
  const days = Object.entries(log).map(([n, g]) => ({ n: +n, g })).filter((x) => x.n <= T);
  if (plan.geb) {
    const g = plan.geb;
    const mine = days.filter((x) => x.n >= startOf(g) + 14);
    out.push({ title: 'Hamilelik takvimi', rows: [
      ['Bugün', weeksText(dayIn(g, T))],
      ['Tahmini doğum', fmtFull(g.dt)],
      ['Gidilen kontroller', CHECKUPS.filter((_, i) => g.kont.includes(i)).map((k) => k.name).join(', ') || 'yok'],
      ['Kanama ya da leke yazılan gün', String(mine.filter((x) => x.g.f).length)],
      ['Hareketler azaldı ya da farklı yazılan gün', String(mine.filter((x) => x.g.h === 'az').length)],
    ] });
  }
  const rows: Section['rows'] = [];
  if (cycle.last) rows.push(['Son regl başlangıcı', fmtFull(cycle.last.start)]);
  if (cycle.avg !== null) {
    rows.push(['Ortalama döngü', `${decimal(cycle.avg)} gün (${cycle.min === cycle.max ? cycle.min : `${cycle.min}–${cycle.max}`})`]);
    if (cycle.used.length > 1) rows.push(['Değişkenlik', `±${decimal(cycle.sd)} gün`]);
    rows.push(['Ortalama regl', `${decimal(cycle.bleed)} gün`]);
  }
  if (rows.length) out.push({ title: 'Döngü', rows });
  if (cycle.rounds.length) {
    out.push({
      title: plan.geb ? 'Önceki döngüler' : 'Son döngüler',
      rows: cycle.rounds.slice(-6).reverse().map((r) => [fmtFull(r.start), `${r.len} gün, regl ${r.bleed} gün${r.out ? ' (ortalamaya katılmadı)' : ''}`]),
    });
  }
  const from = plan.geb ? startOf(plan.geb) + 14 : T - 179;
  const recent = days.filter((x) => x.n >= from);
  const signs = countNames(recent.flatMap((x) => x.g.x ?? [])).slice(0, 12).map(([x, n]): [string, string] => [x, `${n} gün`]);
  const strong = recent.filter((x) => x.g.p === 3).length;
  if (strong) signs.unshift(['Şiddetli ağrı', `${strong} gün`]);
  const heavy = recent.filter((x) => x.g.f === 3).length;
  if (heavy) signs.unshift(['Yoğun kanama', `${heavy} gün`]);
  const odd = recent.filter((x) => x.g.a === 'farkli').length;
  if (odd) signs.push(['Farklı kokulu ya da renkli akıntı', `${odd} gün`]);
  if (signs.length) out.push({ title: plan.geb ? 'Bu dönemde yazılan belirtiler' : 'Son altı ayda yazılan belirtiler', rows: signs });
  if (plan.ilac.length) {
    out.push({
      title: 'İlaç ve vitaminler, son 30 gün',
      rows: plan.ilac.map((m) => [m.ad, `${days.filter((x) => x.n > T - 30 && x.g.t?.includes(m.id)).length} gün alındı`]),
    });
  }
  const sizes = NUM_IDS.flatMap((k): [string, string][] => {
    const r = numReport(log, k, T);
    return r ? [[NUMS[k].title, `${decimal(r.avg, NUMS[k].digits)} ${NUMS[k].unit}, ${r.count} kayıt`]] : [];
  });
  if (sizes.length) out.push({ title: 'Ölçüler, son 30 günün ortalaması', rows: sizes });
  const moods = moodsIn(log, T - 29, T);
  if (moods.length >= ENOUGH) {
    out.push({ title: `Ruh hali, ${fmtRange(T - 29, T)}`, rows: [
      ['Ortalama', `5 üzerinden ${decimal(avgMood(moods))}`],
      ['Kayıt', `${moods.length} gün`],
      ['Kötü ya da çok kötü', `${moods.filter((x) => x.m <= 2).length} gün`],
    ] });
  }
  return { title: `Özet, ${fmtFull(T)}`, sections: out, end: 'Kişinin kendi kayıtlarından çıkarıldı, tıbbi değerlendirme değildir.' };
}
export const reportText = (r: Report) =>
  [r.title, ...r.sections.map((s) => [s.title, ...s.rows.map(([a, b]) => `${a}: ${b}`)].join('\n')), r.end].join('\n\n');

const esc = (s: string) => s.replace(/[&<>"']/g, (x) => `&#${x.charCodeAt(0)};`);
/** Yazdırılacak sayfa; tek renk, resim ya da dış bağlantı yok. */
export function reportHtml(r: Report, name: string): string {
  const part = (s: Section) => `<section><h2>${esc(s.title)}</h2><table>${s.rows.map(([a, b]) => `<tr><th>${esc(a)}</th><td>${esc(b)}</td></tr>`).join('')}</table></section>`;
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Nar</title><style>
@page{size:A4;margin:20mm}body{font:12pt/1.5 sans-serif;color:#222;margin:0}h1{font-size:19pt;margin:0 0 2mm}h2{font-size:13pt;margin:8mm 0 2mm}
p{margin:0;color:#555}table{border-collapse:collapse;width:100%}tr{break-inside:avoid}th,td{text-align:left;padding:2mm 0;border-bottom:.3mm solid #ddd;font-weight:400;vertical-align:top}
td{text-align:right;font-weight:600}h2{break-after:avoid}.end{margin-top:10mm;font-size:10pt}</style></head><body><h1>${esc(r.title)}</h1>${name ? `<p>${esc(name)}</p>` : ''}${r.sections.map(part).join('')}<p class="end">${esc(r.end)}</p></body></html>`;
}
export const reportName = (T: number) => `Döngü özeti ${fmtDay(T)}`;
