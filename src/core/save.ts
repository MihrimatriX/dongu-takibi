import { iso } from './date';
import { decodeLog, decodePlan, encodeDays, encodePlan } from './codec';
import { emptyPlan } from './lists';
import type { Data, Day, Log } from './types';

export type Store = {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
  keys(): string[];
  /** İçindeki yazmaların ya hepsi olur ya hiçbiri. */
  atomic(f: () => void): void;
};

const PLAN = 'plan';
const MONTH = /^m-\d{4}-\d\d$/;
const DAMAGED = 'bozuk-';
/** Kaydın kendisi olmayan küçük bilgiler: son yedeğin günü, ekran kilidi ve otomatik yedek. */
export const BACKUP_DAY = 'yedek';
export const LOCK = 'kilit';
export const AUTO = 'oto';

/**
 * Plan tek anahtarda, günler ay ay durur; bir işaret yalnız o ayı yeniden yazar.
 * Okunamayan bir kayıt silinmez, `bozuk-` önekiyle kenara konur.
 */
export function loadData(store: Store): { data: Data; damaged: boolean } {
  let damaged = false;
  const read = <T>(key: string, parse: (x: unknown) => T): T | null => {
    const raw = store.get(key);
    if (raw === null) return null;
    try {
      return parse(JSON.parse(raw));
    } catch {
      damaged = true;
      store.set(DAMAGED + key, raw);
      return null;
    }
  };
  const plan = read(PLAN, decodePlan) ?? emptyPlan();
  const log: Log = {};
  for (const key of store.keys()) if (MONTH.test(key)) Object.assign(log, read(key, decodeLog));
  /* Plan okunamadıysa bile günler duruyordur: ilk ekrana dönülmez. */
  if (Object.keys(log).length) plan.basladi = true;
  return { data: { plan, log }, damaged };
}

const monthOf = (n: Day) => iso(n).slice(0, 7);

/** Yalnız değişen parçaları yazar. Yarıda kesilirse hiçbiri yazılmamış sayılır; eski ve yeni kayıt birbirine karışmaz. */
export const saveData = (store: Store, prev: Data | null, next: Data): void => store.atomic(() => write(store, prev, next));
function write(store: Store, prev: Data | null, next: Data): void {
  if (prev?.plan !== next.plan) store.set(PLAN, JSON.stringify(encodePlan(next.plan)));
  if (prev?.log === next.log) return;
  const changed = new Set<string>();
  for (const n of Object.keys(next.log)) if (prev?.log[+n] !== next.log[+n]) changed.add(monthOf(+n));
  for (const n of Object.keys(prev?.log ?? {})) if (!(n in next.log)) changed.add(monthOf(+n));
  if (!changed.size) return;
  const months = new Map<string, Log>();
  for (const n of Object.keys(next.log)) {
    const m = monthOf(+n);
    if (!changed.has(m)) continue;
    months.set(m, { ...months.get(m), [n]: next.log[+n]! });
  }
  for (const m of changed) {
    const days = months.get(m);
    if (days) store.set(`m-${m}`, JSON.stringify(encodeDays(days)));
    else store.remove(`m-${m}`);
  }
}

export function eraseData(store: Store): void {
  for (const key of store.keys()) if (key === PLAN || key === BACKUP_DAY || key === AUTO || MONTH.test(key) || key.startsWith(DAMAGED)) store.remove(key);
}
