import { dayOf } from '../src/core/date';
import { emptyPlan } from '../src/core/lists';
import type { Store } from '../src/core/save';
import type { Data, Log } from '../src/core/types';

export const T = dayOf(2026, 11, 27);
export const memory = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  const writes: string[] = [];
  const store: Store = {
    get: (k) => m.get(k) ?? null,
    set: (k, v) => { writes.push(k); m.set(k, v); },
    remove: (k) => { writes.push(k); m.delete(k); },
    keys: () => [...m.keys()],
    atomic: (f) => {
      const before = [...m];
      try {
        f();
      } catch (e) {
        m.clear();
        for (const [k, v] of before) m.set(k, v);
        throw e;
      }
    },
  };
  return { m, writes, store };
};
/** Verilen uzunluklarda biten, sonuncusu `ago` gün önce başlayan regller. */
export function withCycles(lens: number[], ago: number, bleed = 5): Data {
  const log: Log = {};
  let s = T - ago;
  for (const len of [0, ...[...lens].reverse()]) {
    s -= len;
    for (let i = 0; i < bleed && s + i <= T; i++) log[s + i] = { f: 2 };
  }
  return { plan: { ...emptyPlan(), basladi: true }, log };
}
