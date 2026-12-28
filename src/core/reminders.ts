import type { Calc } from './calc';
import { fmtDay, momentOf } from './date';
import { HIDDEN_TEXT } from './lists';
import { listing } from './text';
import type { Day, Plan } from './types';

/** `ask`: bildirimde beş yüz çıkar, dokunulan bu güne yazılır. */
export type Reminder = { at: Date; title: string; body: string; ask?: Day };
/** Önümüzdeki kaç gün için hatırlatma kurulur. Uygulama ya da widget her açıldığında yenilenir. */
const HORIZON = 30;
/** Ön uyarı belirtiden kaç gün önce gelir. */
const EARLY = 2;
/** Randevu günü 08.00'de bir daha haber verir; akşamdan sonra eklenen yarınki randevu da böylece atlanmaz. */
const MORNING = 8 * 60;

/** Açık bir hatırlatma var mı. Randevu hatırlatması baştan açıktır, yaklaşan randevu yoksa sayılmaz. */
export const hasReminders = ({ ayar: s, geb, ilac }: Plan) =>
  s.ruh || ilac.some((m) => m.hat) || (geb ? s.ran && geb.ran.length > 0 : s.regl || s.uyari);

type Line = { n: Day; minute: number; title: string; body: string; ask?: boolean };

/**
 * Kurulacak bildirimler. Alınan ilaç ya da yazılan ruh hali için o gün artık hatırlatma kurulmaz.
 * Aynı dakikadakiler birleşir; sınır dolarsa seyrek olanlar (regl, randevu) önce yerini alır.
 */
export function planReminders(c: Calc, now = new Date(), limit = 60): Reminder[] {
  const { plan, log } = c.data;
  const s = plan.ayar;
  if (!plan.basladi) return [];
  const rare: Line[] = [];
  const daily: Line[] = [];
  if (!plan.geb && s.regl && c.cycle.next && !c.cycle.next.guess) {
    for (const start of c.cycle.next.starts) rare.push({ n: start - s.gun, minute: s.saat, title: 'Reglin yaklaşıyor', body: `Yaklaşık ${s.gun} gün kaldı.` });
  }
  if (!plan.geb && s.uyari) {
    const days = new Map<Day, string[]>();
    for (const p of c.patterns()) days.set(p.n, [...(days.get(p.n) ?? []), p.name]);
    for (const [n, names] of days) rare.push({ n: n - EARLY, minute: s.saat, title: 'Önümüzdeki günler', body: `${fmtDay(n)} dolaylarında olabilir: ${listing(names)}.` });
  }
  if (plan.geb && s.ran) {
    for (const r of plan.geb.ran) rare.push({ n: r.n - 1, minute: s.saat, title: 'Randevun yarın', body: r.ad }, { n: r.n, minute: MORNING, title: 'Randevun bugün', body: r.ad });
  }
  for (let n = c.T; n < c.T + HORIZON; n++) {
    for (const m of plan.ilac) if (m.hat && !log[n]?.t?.includes(m.id)) daily.push({ n, minute: m.saat, title: m.ad, body: 'Zamanı geldi.' });
    if (s.ruh && !log[n]?.m) daily.push({ n, minute: s.ruhSaat, title: 'Bugün nasılsın?', body: 'Bir dokunuşla yazabilirsin.', ask: s.hizli });
  }
  const groups = new Map<number, Line[]>();
  for (const l of [...rare, ...daily]) {
    const at = momentOf(l.n, l.minute).getTime();
    if (at <= now.getTime()) continue;
    const here = groups.get(at);
    if (here) here.push(l);
    else if (groups.size < limit) groups.set(at, [l]);
  }
  return [...groups].sort((a, b) => a[0] - b[0]).map(([at, l]) => ({ at: new Date(at), ...wording(l, s.gizli ? s.gizliMetin || HIDDEN_TEXT : '') }));
}
function wording(l: Line[], hidden: string): Omit<Reminder, 'at'> {
  const mood = l.find((x) => x.ask);
  const ask = mood && { ask: mood.n };
  if (hidden) return { title: hidden, body: mood ? '' : 'Görmek için aç.', ...ask };
  if (l.length === 1) return { title: l[0]!.title, body: l[0]!.body, ...ask };
  return { title: `${l.length} hatırlatman var`, body: l.map((x) => x.title).join(', '), ...ask };
}
