import { bled } from './cycle';
import { ASK, isMany, LIMIT, nameOf } from './lists';
import { dayIn, newPregnancy, START_MAX, TERM } from './pregnancy';
import { lower } from './text';
import type { Ask, Data, Day, DayLog, Flow, ListName, Many, Med, Plan, Pregnancy, Settings, Tracker, Visit } from './types';

/* Kayıt hiç yerinde değişmez; her işlem yeni bir kayıt döndürür. Boş alan ve boş gün saklanmaz. */

export const withPlan = (d: Data, patch: Partial<Plan>): Data => ({ ...d, plan: { ...d.plan, ...patch } });
export const setSettings = (d: Data, patch: Partial<Settings>): Data => withPlan(d, { ayar: { ...d.plan.ayar, ...patch } });

const isEmpty = (v: unknown) =>
  v === undefined || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && v !== null && !Array.isArray(v) && !Object.keys(v).length);
export function setDay(d: Data, n: Day, patch: Partial<DayLog>): Data {
  const day = Object.fromEntries(Object.entries({ ...d.log[n], ...patch }).filter(([, v]) => !isEmpty(v))) as DayLog;
  const log = { ...d.log };
  if (Object.keys(day).length) log[n] = day;
  else delete log[n];
  return { ...d, log };
}
const toggled = (l: string[] | undefined, x: string) => (l?.includes(x) ? l.filter((q) => q !== x) : [...(l ?? []), x]);

/** Aynı seçeneğe ikinci dokunuş kaydı geri alır. */
export const setAsk = <K extends Ask>(d: Data, n: Day, k: K, v: NonNullable<DayLog[K]>): Data =>
  setDay(d, n, { [k]: d.log[n]?.[k] === v ? undefined : v });
export const askText = <K extends Ask>(k: K, v: NonNullable<DayLog[K]>, on: boolean) =>
  `${ASK[k].title}: ${on ? lower(nameOf<unknown>(ASK[k].options, v)) : 'silindi'}`;
export const toggleMany = (d: Data, n: Day, f: Many, x: string): Data => setDay(d, n, { [f]: toggled(d.log[n]?.[f], x) });
export const setNote = (d: Data, n: Day, text: string): Data => setDay(d, n, { n: text.trim() ? text.slice(0, LIMIT.note) : undefined });
export const toggleTaken = (d: Data, n: Day, id: string): Data => setDay(d, n, { t: toggled(d.log[n]?.t, id) });
export function setTracked(d: Data, n: Day, id: string, v: number | null): Data {
  const o = { ...d.log[n]?.o };
  if (v === null) delete o[id];
  else o[id] = v;
  return setDay(d, n, { o });
}

/** Takvimde hızlı işaretleme: dokunulan gün regl günü olur ya da olmaktan çıkar. */
export const QUICK: Flow = 2;
export const toggleBleed = (d: Data, n: Day): Data => setDay(d, n, { f: bled(d.log[n]) ? undefined : QUICK });

/** "Regl bugün başladı". Bugüne kadar açık duran bir hamilelik takvimi varsa dün bitmiş sayılır. */
export const startPeriod = (d: Data, T: Day): Data =>
  setDay(withPlan(d, { gebs: d.plan.gebs.map((g) => (g.son >= T ? { ...g, son: T - 1 } : g)) }), T, { f: QUICK });
export const toggleOut = (d: Data, start: Day): Data =>
  withPlan(d, { haric: d.plan.haric.includes(start) ? d.plan.haric.filter((x) => x !== start) : [...d.plan.haric, start] });

export const FIRST_MAX = 120;
export const FIRST_BLEED = 5;
/** İlk ekran: son reglin ilk günü, biliniyorsa süresi ve döngü uzunluğu. */
export function begin(d: Data, T: Day, first: Day, bleed: number, usual: number): Data {
  let out = withPlan(d, { basladi: true, tipik: usual });
  for (let i = 0; i < bleed && first + i <= T; i++) out = setDay(out, first + i, { f: i < 3 ? 2 : 1 });
  return out;
}

export const USUAL_MIN = 15;
export const USUAL_MAX = 90;
/** Kişinin yazdığı genel döngü süresi; üç döngü dolana kadar tahmin buna dayanır. Boşsa kaldırır, yanlışsa açıklama döner. */
export function usualOf(raw: string): number | string {
  if (!raw.trim()) return 0;
  const n = Number(raw.replace(/\D/g, '')) || 0;
  return n < USUAL_MIN || n > USUAL_MAX ? `${USUAL_MIN} ile ${USUAL_MAX} arasında bir sayı yaz ya da boş bırak.` : n;
}
export const setUsual = (d: Data, raw: string): Data | string => {
  const n = usualOf(raw);
  return typeof n === 'string' ? n : withPlan(d, { tipik: n });
};

/* ---------- listeler ---------- */
export const same = (a: string, b: string) => lower(a.trim()) === lower(b.trim());
/** Listeye ad ekler; gün verildiyse o güne de işaretler. Hata varsa kayıt yerine açıklama döner. */
export function addName(d: Data, list: ListName, raw: string, n?: Day): Data | string {
  const x = raw.trim().slice(0, LIMIT.label);
  if (!x) return 'Önce bir ad yaz.';
  const l = d.plan[list];
  const known = l.find((q) => same(q, x));
  if (!known && l.length >= LIMIT.list) return 'Liste dolu, önce birini kaldır.';
  const name = known ?? x;
  const out = known ? d : withPlan(d, { [list]: [...l, name] });
  const f = isMany(list);
  return n === undefined || out.log[n]?.[f]?.includes(name) ? out : toggleMany(out, n, f, name);
}
export const removeName = (d: Data, list: ListName, x: string): Data => withPlan(d, { [list]: d.plan[list].filter((q) => q !== x) });

export function move<T>(l: T[], i: number, by: -1 | 1): T[] {
  const j = i + by;
  if (i < 0 || j < 0 || j >= l.length) return l;
  const out = [...l];
  [out[i], out[j]] = [out[j]!, out[i]!];
  return out;
}
export const newId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);

const put = <T extends { id: string }>(l: T[], x: T) => (l.some((q) => q.id === x.id) ? l.map((q) => (q.id === x.id ? x : q)) : [...l, x]);
export const saveMed = (d: Data, m: Med): Data => withPlan(d, { ilac: put(d.plan.ilac, m) });
export const saveTracker = (d: Data, t: Tracker): Data => withPlan(d, { takip: put(d.plan.takip, t) });
/** Takip kaldırılınca günlere yazılan değerleri de silinir; geride görünmeyen kayıt kalmaz. */
export function removeTracker(d: Data, id: string): Data {
  let out = withPlan(d, { takip: d.plan.takip.filter((t) => t.id !== id) });
  for (const n of Object.keys(d.log)) if (d.log[+n]?.o?.[id] !== undefined) out = setTracked(out, +n, id, null);
  return out;
}
export function removeMed(d: Data, id: string): Data {
  let out = withPlan(d, { ilac: d.plan.ilac.filter((m) => m.id !== id) });
  for (const n of Object.keys(d.log)) if (d.log[+n]?.t?.includes(id)) out = toggleTaken(out, +n, id);
  return out;
}

/* ---------- hamilelik takvimi ---------- */
/** `from`: girilen tarih son reglin ilk günü mü, tahmini doğum günü mü. */
export type DateKind = 'sat' | 'dog';
export function dueFrom(kind: DateKind, n: Day | null, T: Day): Day | string {
  const dt = n === null ? null : kind === 'sat' ? n + TERM : n;
  const day = dt === null ? -1 : dayIn({ dt }, T);
  if (dt !== null && day >= 0 && day <= START_MAX) return dt;
  return kind === 'sat' ? `Bugünden önceki ${START_MAX} gün içinden bir tarih seç.` : 'Bu tarih bir hamilelik takvimine uymuyor, yeniden bak.';
}
export const openPregnancy = (d: Data, dt: Day, T: Day): Data =>
  withPlan(d, { basladi: true, geb: d.plan.geb ? { ...d.plan.geb, dt } : newPregnancy(dt, T) });
/** Kapatır; dönem geçmişte kalır ve ortalamalara girmez. */
export const closePregnancy = (d: Data, T: Day): Data =>
  d.plan.geb ? withPlan(d, { geb: null, gebs: [...d.plan.gebs, { ...d.plan.geb, son: bled(d.log[T]) ? T : T - 1 }].slice(-LIMIT.past) }) : d;
/** Yanlışlıkla açıldıysa hiç açılmamış gibi. */
export const cancelPregnancy = (d: Data): Data => withPlan(d, { geb: null });
export const CANCEL_DAYS = 14;
const onPregnancy = (d: Data, f: (g: Pregnancy) => Partial<Pregnancy>): Data => (d.plan.geb ? withPlan(d, { geb: { ...d.plan.geb, ...f(d.plan.geb) } }) : d);
export const toggleCheckup = (d: Data, i: number) => onPregnancy(d, (g) => ({ kont: g.kont.includes(i) ? g.kont.filter((x) => x !== i) : [...g.kont, i].sort() }));
export function addVisit(d: Data, v: { n: Day | null; ad: string }, T: Day): Data | string {
  if (v.n === null || v.n < T) return 'Bugün ya da sonrası için bir gün seç.';
  if ((d.plan.geb?.ran.length ?? 0) >= LIMIT.visits) return 'Liste dolu, önce birini kaldır.';
  const one: Visit = { n: v.n, ad: v.ad.trim().slice(0, LIMIT.visit) || 'Doktor randevusu' };
  return onPregnancy(d, (g) => ({ ran: [...g.ran, one].sort((a, b) => a.n - b.n) }));
}
export const removeVisit = (d: Data, v: Visit) => onPregnancy(d, (g) => ({ ran: g.ran.filter((x) => x !== v) }));
export const toggleTodo = (d: Data, i: number) => onPregnancy(d, (g) => ({ liste: g.liste.map((x, k) => (k === i ? { ...x, ok: !x.ok } : x)) }));
export const removeTodo = (d: Data, i: number) => onPregnancy(d, (g) => ({ liste: g.liste.filter((_, k) => k !== i) }));
export function addTodo(d: Data, raw: string): Data | string {
  const ad = raw.trim().slice(0, LIMIT.todo);
  if (!ad) return 'Önce maddeyi yaz.';
  if ((d.plan.geb?.liste.length ?? 0) >= LIMIT.todos) return 'Liste dolu, önce birini kaldır.';
  return onPregnancy(d, (g) => ({ liste: [...g.liste, { ad, ok: false }] }));
}
