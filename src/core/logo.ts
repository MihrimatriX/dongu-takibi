/*
 * Nar'ın çizimi; 1024 birimlik karede. Uygulama, simgeler ve site aynı çizimi kullanır (araclar/logo.mjs).
 * Yedi tane bir haftanın günleridir, üçü regl günü gibi koyu durur.
 */
const CROWN = 'M446 372 C440 322 418 282 388 236 L462 268 L512 206 L562 268 L636 236 C606 282 584 322 578 372 Z';
const BODY = 'M512 336 C676 336 786 446 786 590 C786 736 668 836 512 836 C356 836 238 736 238 590 C238 446 348 336 512 336 Z';
const SEEDS = [0, 1, 2, 3, 4, 5, 6].map((i) => {
  const a = ((i - 1) / 6) * 2 * Math.PI;
  return i ? [512 + 142 * Math.sin(a), 588 - 142 * Math.cos(a)] : [512, 588];
}).map(([x, y]) => [Math.round(x! * 10) / 10, Math.round(y! * 10) / 10] as const);
const isDark = (i: number) => i > 0 && i < 4;

/** `fruit` meyvenin, `dark` koyu tanelerin, `pale` açık tanelerin rengi. */
export const narMark = (fruit: string, dark: string, pale: string) =>
  `<path d="${CROWN}" fill="${fruit}" stroke="${fruit}" stroke-width="26" stroke-linejoin="round"/><path d="${BODY}" fill="${fruit}"/>${
    SEEDS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="52" fill="${isDark(i) ? dark : pale}"/>`).join('')}`;
/** Tek renk çizim (bildirim, temalı simge): koyu taneler delik, açık taneler `pale` kadar dolu. */
export const narHollow = (pale: number) =>
  `<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="1024">${narMark('#fff', '#000', `rgb(${Math.round(pale * 255)},${Math.round(pale * 255)},${Math.round(pale * 255)})`)}</mask><rect width="1024" height="1024" fill="#fff" mask="url(#m)"/>`;
/** Yalnız meyvenin çevresi: 0–1024 yerine sıkı bir kare. */
export const NAR_BOX = '192 180 640 680';
export const narXml = (fruit: string, dark: string, pale: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${NAR_BOX}">${narMark(fruit, dark, pale)}</svg>`;
