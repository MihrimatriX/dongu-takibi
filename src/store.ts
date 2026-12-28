import { useSyncExternalStore } from 'react';
import * as A from './core/actions';
import { decodeAuto, type Auto } from './core/auto';
import { createCalc, type Calc } from './core/calc';
import { today as todayOf } from './core/date';
import { demoData } from './core/demo';
import { emptyPlan } from './core/lists';
import { afterRight, afterWrong, decodeLock, encodeLock, hasPin, noLock, shouldLock, type Lock } from './core/lock';
import { AUTO, BACKUP_DAY, eraseData, loadData, LOCK, saveData } from './core/save';
import type { Data, Day, ListName, Settings } from './core/types';
import { dropFolder } from './platform/file';
import { askBody, digest, newSalt, setCurtain } from './platform/guard';
import { storage } from './platform/storage';

export type Toast = { id: number; text: string; undo?: () => void };
export type View = 'bugun' | 'takvim' | 'analiz' | 'rehber' | 'ayar';
export type Tab = 'geb' | 'dongu' | 'duygu' | 'takip';
export type Sheet = { back?: Sheet } & (
  | { kind: 'day'; n: Day }
  | { kind: 'mood'; n: Day }
  | { kind: 'week'; w: number }
  | { kind: 'article'; id: string }
  /** `q`: aranmakta olan söz; bir günden geri dönülünce durur. */
  | { kind: 'journal'; q?: string }
  /** `n`: yeni randevu için hazır gelen gün. */
  | { kind: 'checkups'; n?: Day }
  | { kind: 'list'; list: ListName }
  | { kind: 'parts'; of: 'bugun' | 'analiz' }
  | { kind: 'med' | 'tracker'; id?: string }
  | { kind: 'pin'; step: 'new' | 'off' | 'change' }
  | {
      kind: 'phase' | 'dangers' | 'todos' | 'pregnancy' | 'pregnancyEnd' | 'meds' | 'trackers'
        | 'reminders' | 'lock' | 'backup' | 'auto' | 'restore' | 'erase' | 'doctor' | 'widgets' | 'about' | 'first' | 'length';
    }
);

export type State = {
  /** Ekranda görünen kayıt: kişinin kendisi ya da bakmak için açılan örnek. */
  data: Data;
  calc: Calc;
  demo: boolean;
  today: Day;
  /** Selam günün saatine göre değişir. */
  hour: number;
  view: View;
  /** Takvimde bugünden kaç ay ileride ya da geride. */
  month: number;
  tab: Tab;
  sheet: Sheet | null;
  toast: Toast | null;
  lock: Lock;
  locked: boolean;
  /** Son yedeğin alındığı gün. */
  backedUp: Day | null;
  /** Otomatik yedek; kapalıysa null. */
  auto: Auto | null;
};

const loaded = loadData(storage);
/** Kaydedilen gerçek kayıt. Hatırlatmalar ve widget'lar yalnız bunu kullanır. */
let real = loaded.data;
let realCache: Calc | null = null;
const now = todayOf();
const lock = decodeLock(storage.get(LOCK));
const backupDay = (raw: string | null) => (raw && Number.isInteger(+raw) ? +raw : null);
let state: State = {
  data: real, calc: createCalc(real, now), demo: false, today: now, hour: new Date().getHours(),
  view: 'bugun', month: 0, tab: real.plan.geb ? 'geb' : 'dongu', sheet: null, toast: null,
  lock, locked: hasPin(lock), backedUp: backupDay(storage.get(BACKUP_DAY)), auto: decodeAuto(storage.get(AUTO)),
};
void setCurtain(lock.perde);

const listeners = new Set<() => void>();
const dataListeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
/** Gerçek kayıt ya da gün değişince çalışır: hatırlatmalar ve widget buradan yenilenir. */
export const onDataChange = (f: () => void) => {
  dataListeners.add(f);
  return () => void dataListeners.delete(f);
};
const changed = () => dataListeners.forEach((f) => f());
export const getState = () => state;
export function useStore<T>(pick: (s: State) => T): T {
  const read = () => pick(state);
  return useSyncExternalStore(subscribe, read, read);
}
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((f) => f());
}
export function realCalc(): Calc {
  const T = todayOf();
  if (!state.demo && state.today === T) return state.calc;
  if (realCache?.data !== real || realCache.T !== T) realCache = createCalc(real, T);
  return realCache;
}

let toastId = 0;
const toastOf = (text: string, undo?: () => void): Toast => ({ id: ++toastId, text, undo });
export const say = (text: string, undo?: () => void) => set({ toast: toastOf(text, undo) });
export const hideToast = (id: number) => {
  if (state.toast?.id === id) set({ toast: null });
};
if (loaded.damaged) state.toast = toastOf('Kaydın bir bölümü okunamadı, kopyası telefonda duruyor');

/** Gerçek kaydı telefona yazar; yer kalmadıysa false. */
function keep(next: Data): boolean {
  try {
    saveData(storage, real, next);
  } catch {
    return false;
  }
  real = next;
  return true;
}
type After = { say?: string; undo?: boolean; sheet?: Sheet | null; tab?: Tab; view?: View };
/**
 * Kaydı değiştirir. İşlem bir uyarı metni döndürdüyse hiçbir şeyi değiştirmez, metni geri verir.
 * "Geri al" ancak araya başka bir değişiklik girmediyse eski haline döner.
 */
export function commit(next: Data | string, { say: text, undo, ...extra }: After = {}): string | null {
  if (typeof next === 'string') return next;
  const before = state.data;
  if (next !== before) {
    if (!state.demo && !keep(next)) {
      say('Kaydedilemedi, telefonda yer kalmamış olabilir');
      return null;
    }
    set({ data: next, calc: createCalc(next, state.today), toast: null, ...extra });
    if (!state.demo) changed();
  } else set(extra);
  if (text) say(text, undo && next !== before ? () => { if (state.data === next) commit(before, { say: 'Geri alındı' }); } : undefined);
  return null;
}
/** Şimdiki kayıttan yenisini yapar: `edit((d) => A.setAsk(d, …))`. */
export const edit = (f: (d: Data, T: Day) => Data | string, after?: After) => commit(f(state.data, state.today), after);
/** Widget'ın ve bildirimin düğmeleri: örnek kayıtlara bakılırken bile yalnız gerçek kaydı değiştirir. */
export function editReal(f: (d: Data, T: Day) => Data) {
  if (!state.demo) return void edit(f);
  if (keep(f(real, state.today))) changed();
}
export const setSettings = (patch: Partial<Settings>, after?: After) => edit((d) => A.setSettings(d, patch), after);

/** Gün değiştiyse ekranı yeni güne taşır. */
export function tick() {
  const hour = new Date().getHours();
  if (hour !== state.hour) set({ hour });
  const T = todayOf();
  if (T === state.today) return;
  set({ today: T, calc: createCalc(state.data, T) });
  changed();
}

export const setView = (view: View) => set({ view, ...(view === 'takvim' ? { month: 0 } : {}) });
export const setMonth = (month: number) => set({ month });
export const setTab = (tab: Tab) => set({ tab });
export const openSheet = (sheet: Sheet | null) => set(sheet ? { sheet, toast: null } : { sheet });
/** Kaydedilmemiş yazıyla çıkılınca söyler; "Geri al" pencereyi yeniden açar. */
export const lost = () => say('Yazdıkların kaydedilmedi');

export const startDemo = (pregnant: boolean) => {
  const data = demoData(state.today, pregnant);
  set({ data, calc: createCalc(data, state.today), demo: true, view: 'bugun', month: 0, tab: pregnant ? 'geb' : 'dongu', sheet: null, toast: null });
};
export const endDemo = () =>
  set({ data: real, calc: createCalc(real, state.today), demo: false, view: 'bugun', month: 0, tab: real.plan.geb ? 'geb' : 'dongu', sheet: null, toast: null });

/** Widget'tan gelen `dongutakibi://…` adresleri; tanımadığını yok sayar. */
export function openLink(url: string) {
  const to = /^dongutakibi:\/\/(bugun|takvim|gun|duygu|ilac)\/?$/.exec(url)?.[1];
  if (!to) return;
  tick();
  if (state.demo) endDemo();
  if (!real.plan.basladi) return;
  set({ view: to === 'takvim' ? 'takvim' : 'bugun', month: 0, sheet: to === 'gun' ? { kind: 'day', n: state.today } : to === 'duygu' ? { kind: 'mood', n: state.today } : null });
}

/* Yedek ve silme */
export function noteBackup() {
  try {
    storage.set(BACKUP_DAY, String(state.today));
  } catch {
    /* Yalnız "son yedek" yazısı eskir. */
  }
  set({ backedUp: state.today });
}
export function setAuto(next: Auto | null): boolean {
  try {
    if (next) storage.set(AUTO, JSON.stringify(next));
    else storage.remove(AUTO);
  } catch {
    return false;
  }
  set({ auto: next });
  return true;
}
/** Okunan yedeği şimdiki kaydın yerine koyar. */
export function restore(next: Data) {
  if (state.demo) endDemo();
  commit(next, { say: 'Yedek geri yüklendi', undo: real.plan.basladi, sheet: null, view: 'bugun', tab: next.plan.geb ? 'geb' : 'dongu' });
}
/** Kayıtları, ayarları ve şifreyi siler. Geri dönüşü yoktur. */
export function eraseAll() {
  try {
    storage.atomic(() => {
      eraseData(storage);
      storage.remove(LOCK);
    });
  } catch {
    return say('Silinemedi, bir daha dene');
  }
  real = { plan: emptyPlan(), log: {} };
  if (state.auto) dropFolder(state.auto.uri);
  void setCurtain(false);
  set({
    data: real, calc: createCalc(real, state.today), demo: false, view: 'bugun', month: 0, tab: 'dongu', sheet: null,
    lock: noLock(), locked: false, backedUp: null, auto: null, toast: toastOf('Her şey silindi'),
  });
  changed();
}

/* Kilit */
function setLock(next: Lock): boolean {
  try {
    storage.set(LOCK, encodeLock(next));
  } catch {
    say('Kaydedilemedi, telefonda yer kalmamış olabilir');
    return false;
  }
  set({ lock: next });
  return true;
}
export const changeLock = (patch: Partial<Pick<Lock, 'bio' | 'sure' | 'perde'>>) => {
  if (setLock({ ...state.lock, ...patch }) && patch.perde !== undefined) void setCurtain(patch.perde);
};
export async function setPin(pin: string) {
  const tuz = newSalt();
  if (setLock({ ...state.lock, tuz, ozet: await digest(tuz + pin), yanlis: 0, bekle: 0 })) set({ sheet: { kind: 'lock' }, toast: toastOf('Şifre kaydedildi') });
}
export const removePin = () => {
  if (setLock({ ...noLock(), perde: state.lock.perde })) set({ sheet: null, toast: toastOf('Şifre kapatıldı') });
};
/** Şifre doğruysa true. Yanlışlar sayılır, beşten sonra bekleme başlar. */
export async function checkPin(pin: string): Promise<boolean> {
  const ok = (await digest(state.lock.tuz + pin)) === state.lock.ozet;
  const next = ok ? afterRight(state.lock) : afterWrong(state.lock, Date.now());
  if (next !== state.lock) setLock(next);
  return ok;
}
export const lockNow = () => set({ locked: true, toast: null });
export const unlock = () => set({ locked: false });
export const unlockWithBody = async () => {
  if (await hold(askBody)) unlock();
};

let held = 0;
let leftAt = 0;
/** Dosya seçici, yazdırma ya da izin ekranı açıkken uygulama arkada kalır; dönüşte hemen kilitlenmesin. */
export async function hold<T>(f: () => Promise<T>): Promise<T> {
  held++;
  try {
    return await f();
  } finally {
    /* Uygulamanın öne geldiği haberi sonuçtan sonra gelebilir. */
    setTimeout(() => held--, 800);
  }
}
const HELD_MAX = 60_000;
export function onLeave() {
  leftAt = Date.now();
  if (!held && !state.locked && shouldLock(state.lock, 0)) lockNow();
}
export function onReturn() {
  if (!leftAt) return;
  const gone = Date.now() - leftAt;
  leftAt = 0;
  if (state.locked || (held && gone >= 0 && gone < HELD_MAX)) return;
  if (shouldLock(state.lock, gone)) lockNow();
}
