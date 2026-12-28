import { fromIso, iso } from './date';
import { ASK, CARDS, COLORS, emptyPlan, HIDEABLE, LIMIT, LISTS_VERSION, MODES, NEW_PREGNANT, NEW_SYMPTOMS, NUM_IDS, NUMS, USUAL_MAX, USUAL_MIN } from './lists';
import { newPregnancy, startOf } from './pregnancy';
import { lower } from './text';
import type { Ask, Data, Day, DayLog, Log, Many, Med, PastPregnancy, Plan, Pregnancy, Settings, Tracker } from './types';

/*
 * Kaydın yazılı hali. Günler okunabilir tarih olarak yazılır ("2026-12-27"), okurken her alan
 * tek tek denetlenir: elle değiştirilmiş ya da yarım kalmış bir dosya uygulamayı bozamaz.
 */
type Json = Record<string, unknown>;
const isObject = (x: unknown): x is Json => typeof x === 'object' && x !== null && !Array.isArray(x);
const list = (x: unknown): unknown[] => (Array.isArray(x) ? x : []);
const text = (x: unknown, max: number) => (typeof x === 'string' ? x.trim().slice(0, max) : '');
const labels = (x: unknown) => [...new Set(list(x).map((v) => text(v, LIMIT.label)).filter(Boolean))].slice(0, LIMIT.list);
const minute = (x: unknown): number | null => {
  if (typeof x === 'number') return Number.isInteger(x) && x >= 0 && x < 1440 ? x : null;
  const m = typeof x === 'string' ? /^([01]\d|2[0-3]):([0-5]\d)$/.exec(x) : null;
  return m ? +m[1]! * 60 + +m[2]! : null;
};
const ID = /^[\w-]{1,24}$/;
const ids = (x: unknown) => [...new Set(list(x).filter((v): v is string => typeof v === 'string' && ID.test(v)))].slice(0, 30);
const mustDay = (x: unknown): Day => {
  const n = fromIso(x);
  if (n === null) throw new Error('tarih okunamadı');
  return n;
};

export const encodeDays = (log: Log): Json =>
  Object.fromEntries(Object.keys(log).map(Number).sort((a, b) => a - b).map((n) => [iso(n), log[n]]));

const ASKS: Ask[] = ['f', 'p', 'm', 'e', 'h', 'a', 'c'];
const MANY: Many[] = ['x', 'd', 'k'];
/** İlk ekran örneğindeki dört ruh hali. */
const OLD_MOOD: Record<string, [number, string?]> = { iyi: [4], sakin: [4, 'Sakin'], gergin: [2, 'Gergin'], uzgun: [2, 'Üzgün'] };

function decodeDay(raw: unknown): DayLog | null {
  if (!isObject(raw)) return null;
  const g: Json = { ...raw };
  const old = typeof g.m === 'string' ? OLD_MOOD[g.m] : undefined;
  if (old) {
    g.m = old[0];
    if (old[1]) g.d = [old[1]];
  }
  const out: Json = {};
  for (const k of ASKS) if ((ASK[k].options as readonly (readonly [unknown, string])[]).some((o) => o[0] === g[k])) out[k] = g[k];
  for (const k of MANY) {
    const l = labels(g[k]);
    if (l.length) out[k] = l;
  }
  for (const k of NUM_IDS) {
    const v = g[k];
    if (typeof v === 'number' && v >= NUMS[k].min && v <= NUMS[k].max) out[k] = v;
  }
  const note = typeof g.n === 'string' ? g.n.slice(0, LIMIT.note) : '';
  if (note.trim()) out.n = note;
  const taken = ids(g.t);
  if (taken.length) out.t = taken;
  if (isObject(g.o)) {
    const o = Object.entries(g.o).filter(([k, v]) => ID.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e5).slice(0, 30);
    if (o.length) out.o = Object.fromEntries(o);
  }
  return Object.keys(out).length ? (out as DayLog) : null;
}
export function decodeLog(x: unknown): Log {
  if (!isObject(x)) throw new Error('günler okunamadı');
  const log: Log = {};
  for (const [k, v] of Object.entries(x)) {
    const g = decodeDay(v);
    const n = mustDay(k);
    if (g) log[n] = g;
  }
  return log;
}

const encodeVisits = (g: Pregnancy) => g.ran.map((r) => ({ n: iso(r.n), ad: r.ad }));
const encodePregnancy = (g: Pregnancy | PastPregnancy): Json => ({
  ...g, dt: iso(g.dt), ac: iso(g.ac), ran: encodeVisits(g), ...('son' in g ? { son: iso(g.son) } : {}),
});
export const encodePlan = (p: Plan): Json => ({
  ...p, haric: p.haric.map(iso), dahil: p.dahil.map(iso), geb: p.geb && encodePregnancy(p.geb), gebs: p.gebs.map(encodePregnancy),
});

function decodePregnancy(x: unknown): Pregnancy {
  if (!isObject(x)) throw new Error('hamilelik takvimi okunamadı');
  const dt = mustDay(x.dt);
  const g = newPregnancy(dt, fromIso(x.ac) ?? dt - 280);
  /* İlk sürümde kontroller {0:1} biçimindeydi. */
  const done = Array.isArray(x.kont) ? x.kont : isObject(x.kont) ? Object.keys(x.kont).filter((k) => (x.kont as Json)[k]).map(Number) : [];
  g.kont = [0, 1, 2, 3].filter((i) => done.includes(i));
  g.ran = list(x.ran).slice(0, LIMIT.visits).flatMap((r) => {
    const n = isObject(r) ? fromIso(r.n) : null;
    const ad = isObject(r) ? text(r.ad, LIMIT.visit) : '';
    return n !== null && ad ? [{ n, ad }] : [];
  });
  if (Array.isArray(x.liste)) {
    g.liste = x.liste.slice(0, LIMIT.todos).flatMap((r) => {
      const ad = isObject(r) ? text(r.ad, LIMIT.todo) : '';
      return ad ? [{ ad, ok: (r as Json).ok === true }] : [];
    });
  }
  return g;
}
const decodePast = (x: unknown): PastPregnancy => ({ ...decodePregnancy(x), son: mustDay((x as Json).son) });

function decodeMeds(x: unknown): Med[] {
  const out: Med[] = [];
  for (const r of list(x)) {
    if (!isObject(r) || typeof r.id !== 'string' || !ID.test(r.id) || out.some((m) => m.id === r.id)) continue;
    const ad = text(r.ad, LIMIT.label);
    if (ad && out.length < LIMIT.meds) out.push({ id: r.id, ad, saat: minute(r.saat) ?? 21 * 60, hat: r.hat === true });
  }
  return out;
}
function decodeTrackers(x: unknown): Tracker[] {
  const out: Tracker[] = [];
  for (const r of list(x)) {
    if (!isObject(r) || typeof r.id !== 'string' || !ID.test(r.id) || out.some((m) => m.id === r.id)) continue;
    const ad = text(r.ad, LIMIT.label);
    const birim = text(r.birim, LIMIT.unit);
    if (ad && out.length < LIMIT.trackers) out.push({ id: r.id, ad, tur: r.tur === 'var' ? 'var' : 'sayi', ...(birim && r.tur !== 'var' ? { birim } : {}) });
  }
  return out;
}
/** Kayıtlı sıra korunur; sonradan eklenen kart hazır sıradaki komşusunun ardına, komşusu yoksa sona gelir. */
const orderOf = (x: unknown) => {
  const all: string[] = CARDS.map((c) => c[0]);
  const known = [...new Set(list(x).filter((v): v is string => all.includes(v as string)))];
  all.forEach((v, i) => {
    if (known.includes(v)) return;
    const at = known.indexOf(all[i - 1] ?? '');
    known.splice(at < 0 ? known.length : at + 1, 0, v);
  });
  return known;
};
function decodeSettings(x: unknown): Settings {
  const out = emptyPlan().ayar;
  if (!isObject(x)) return out;
  for (const k of ['dogurgan', 'hormon', 'regl', 'uyari', 'ran', 'ruh', 'gizli', 'wgizli', 'kurulum'] as const) if (typeof x[k] === 'boolean') out[k] = x[k];
  for (const k of ['saat', 'ruhSaat'] as const) out[k] = minute(x[k]) ?? out[k];
  if ([1, 2, 3, 5].includes(x.gun as number)) out.gun = x.gun as number;
  /* Yüzler konuyu belli eder: seçilmemişse yalnız konusu zaten görünen bildirimde çıkar. */
  out.hizli = typeof x.hizli === 'boolean' ? x.hizli : !out.gizli;
  out.ad = text(x.ad, LIMIT.name);
  out.gizliMetin = text(x.gizliMetin, 40);
  out.renk = COLORS.find((c) => c[0] === x.renk)?.[0] ?? out.renk;
  const mode = x.tema === 'light' ? 'acik' : x.tema === 'dark' ? 'koyu' : x.tema;
  out.tema = MODES.find((m) => m[0] === mode)?.[0] ?? '';
  const hidden = Array.isArray(x.kapali) ? x.kapali : isObject(x.kapali) ? Object.keys(x.kapali).filter((k) => (x.kapali as Json)[k]) : [];
  out.kapali = HIDEABLE.filter((k) => hidden.includes(k));
  out.sira = orderOf(x.sira);
  return out;
}
const typical = (x: unknown) => (typeof x === 'number' && x >= USUAL_MIN && x <= USUAL_MAX ? Math.round(x) : 0);

export function decodePlan(x: unknown): Plan {
  if (!isObject(x)) throw new Error('ayarlar okunamadı');
  const out = emptyPlan();
  out.basladi = x.basladi === true;
  for (const k of ['haric', 'dahil'] as const) out[k] = list(x[k]).flatMap((v) => fromIso(v) ?? []);
  out.tipik = typical(x.tipik);
  for (const k of ['bel', 'belG', 'duy', 'etk'] as const) if (Array.isArray(x[k])) out[k] = labels(x[k]);
  /* Kişinin kaldırdıkları geri gelmez: yeni belirtiler yalnız bir kez, eski kayıt ilk okunduğunda katılır. */
  if (!(typeof x.v === 'number' && x.v >= LISTS_VERSION)) {
    const join = (have: string[], more: string[]) => [...have, ...more.filter((m) => !have.some((h) => lower(h) === lower(m)))].slice(0, LIMIT.list);
    out.bel = join(out.bel, NEW_SYMPTOMS);
    out.belG = join(out.belG, NEW_PREGNANT);
  }
  out.ilac = decodeMeds(x.ilac);
  out.takip = decodeTrackers(x.takip);
  out.geb = x.geb ? decodePregnancy(x.geb) : null;
  out.gebs = list(x.gebs).slice(0, LIMIT.past).map(decodePast);
  out.ayar = decodeSettings(x.ayar);
  return out;
}

/* ---------- yedek dosyası ---------- */
export const APP_ID = 'dongu-takibi';
const VERSION = 3;
export const encodeBackup = (d: Data, T: Day) =>
  JSON.stringify({ uygulama: APP_ID, surum: VERSION, tarih: iso(T), plan: encodePlan(d.plan), gunler: encodeDays(d.log) });

/** Yedeği okur. Tanımadığı ya da bozuk bir dosyada hata verir; hiçbir şey yarım yüklenmez. */
export function decodeBackup(raw: string, T: Day): Data {
  const j: unknown = JSON.parse(raw);
  if (!isObject(j)) throw new Error('yedek değil');
  const data = j.surum === 1 || j.surum === 2 ? fromSample(j) : j.uygulama === APP_ID && j.surum === VERSION ? { plan: decodePlan(j.plan), log: decodeLog(j.gunler) } : null;
  if (!data) throw new Error('yedek değil');
  /* Batıya yolculukta yedek "yarın" alınmış görünebilir; bir gün pay bırakılır. */
  if (Object.keys(data.log).some((n) => +n > T + 1)) throw new Error('gelecekte gün var');
  if (data.plan.geb && T + 1 < startOf(data.plan.geb)) throw new Error('hamilelik takvimi bugüne uymuyor');
  data.plan.basladi = true;
  return data;
}
/** Tıklanabilir ekran örneğinden alınan yedekler (sürüm 1 ve 2). */
function fromSample(j: Json): Data {
  const log = decodeLog(j.log);
  const plan = decodePlan(j);
  const s = isObject(j.ayar) ? j.ayar : {};
  const taken = list(j.hap).flatMap((v) => fromIso(v) ?? []);
  if (s.hap === true || taken.length) {
    plan.ilac = [{ id: 'ilac1', ad: text(s.hapAd, LIMIT.label) || 'Vitamin', saat: minute(s.hapSaat) ?? 21 * 60, hat: s.hap === true }];
    for (const n of taken) log[n] = { ...log[n], t: ['ilac1'] };
  }
  plan.ayar.kurulum = true;
  return { plan, log };
}
