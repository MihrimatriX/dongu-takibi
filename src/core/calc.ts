import { cycleOf, expected, fertileOf, patternsOf, phaseNow, summaryOf } from './cycle';
import { cycleRing, weekRing } from './ring';
import type { Data, Day } from './types';

/** İlk okunduğunda hesaplanır, sonra saklanır. Kayıt değişince yeni bir hesap kurulur. */
function lazy<T>(make: () => T): () => T {
  let box: { v: T } | null = null;
  return () => (box ??= { v: make() }).v;
}
export function createCalc(data: Data, T: Day) {
  const cycle = cycleOf(data, T);
  return {
    data, T, cycle,
    summary: summaryOf(cycle),
    expected: lazy(() => expected(cycle)),
    fertile: lazy(() => fertileOf(cycle, data.plan)),
    phase: lazy(() => phaseNow(cycle, data.plan)),
    patterns: lazy(() => patternsOf(cycle, data.log)),
    ring: lazy(() => (data.plan.geb ? weekRing(data.plan.geb.dt, T) : cycleRing(cycle, data))),
  };
}
export type Calc = ReturnType<typeof createCalc>;
