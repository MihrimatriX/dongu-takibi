import type { Mood } from './types';

/** Beş ruh hali yüzü, tek renk: ruh hali iyileştikçe yüz koyulaşır. 32 birimlik karede. */
export const FACE_OPACITY = [0, 0.14, 0.3, 0.52, 0.78, 1] as const;
const MOUTH = [
  '', 'M10 23.5q6-6 12 0M8.6 9.4l3.8 1.7M23.4 9.4l-3.8 1.7', 'M10 22.4q6-4.2 12 0', 'M10.5 20.8h11', 'M10 19.4q6 5 12 0',
  'M9.6 18.6a6.6 6 0 0 0 12.8 0z',
] as const;
export type FaceColors = Record<'acc' | 'on' | 'ink', string>;
export function faceXml(m: Mood, t: FaceColors, size = 32): string {
  const line = m > 3 ? t.on : t.ink;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32"><circle cx="16" cy="16" r="15" fill="${t.acc}" fill-opacity="${FACE_OPACITY[m]}"/>`
    + `<circle cx="11" cy="13.6" r="1.7" fill="${line}"/><circle cx="21" cy="13.6" r="1.7" fill="${line}"/>`
    + `<path d="${MOUTH[m]}" fill="${m === 5 ? line : 'none'}" stroke="${line}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
