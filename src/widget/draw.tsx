import type { ReactElement } from 'react';
import type { Calc } from '../core/calc';
import { themeOf, type Theme } from '../ui/palette';
import { Message, type Size } from './parts';
import { MedsWidget, MonthWidget, MoodWidget, RingWidget, WeekWidget } from './Widgets';

/** `app.json` içindeki adlar. */
export const NAMES = ['Halka', 'Hafta', 'Ay', 'Ilac', 'Duygu'] as const;
export type Name = (typeof NAMES)[number];
const VIEW = { Halka: RingWidget, Hafta: WeekWidget, Ay: MonthWidget, Ilac: MedsWidget, Duygu: MoodWidget };

/** Bazı ana ekranlar ölçüyü bildirmez; o zaman orta bir boy kabul edilir. */
const known = (x: number) => (x >= 40 ? x : 160);

export function draw(name: Name, c: Calc, t: Theme, given: Size): ReactElement {
  if (!c.data.plan.basladi) return <Message t={t} text="Başlamak için dokun" />;
  const View = VIEW[name];
  /* Kütüphane bileşenleri kendisi çağırır; kök de düz bir çağrının sonucu olmalı. */
  return View({ c, t, size: { width: known(given.width), height: known(given.height) } });
}
/** Açık ve koyu çizim. Uygulamada biri seçildiyse widget de öyle kalır, yoksa telefona uyar. */
export function both(name: Name, c: Calc, size: Size) {
  const { renk, tema } = c.data.plan.ayar;
  return { light: draw(name, c, themeOf(renk, tema === 'koyu'), size), dark: draw(name, c, themeOf(renk, tema !== 'acik'), size) };
}
