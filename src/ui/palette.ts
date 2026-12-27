import type { ColorName, ModeName } from '../core/types';

export type Hex = `#${string}`;
type Pair = readonly [light: Hex, dark: Hex];

/* Nötr tonlar herkeste aynıdır; uygulamanın tek rengi COLORS içinden seçilir. */
const BASE = {
  bg: ['#ffffff', '#181416'], card: ['#ffffff', '#201b1d'], fill: ['#f4f2f3', '#2a2427'],
  ink: ['#271f22', '#efe8ea'], mut: ['#6a5e62', '#b3a6aa'], line: ['#e8e2e4', '#3a3235'],
  ring: ['#b5a9ad', '#645a5e'], field: ['#93858a', '#74686d'], danger: ['#a8322b', '#f09a92'],
} as const satisfies Record<string, Pair>;
type Accent = Record<'acc' | 'on' | 'soft' | 'mid', Pair>;
const COLORS: Record<ColorName, Accent> = {
  gul: { acc: ['#8c3552', '#e8a0b5'], on: ['#ffffff', '#2c121b'], soft: ['#f7e6eb', '#35222a'], mid: ['#d9a3b4', '#8d5467'] },
  yesil: { acc: ['#28734f', '#7fcfa9'], on: ['#ffffff', '#1c2722'], soft: ['#e7f0ec', '#27302c'], mid: ['#9cbfae', '#4e7562'] },
  mavi: { acc: ['#2f63b0', '#9bbcf2'], on: ['#ffffff', '#20252c'], soft: ['#e8eef6', '#2c2d37'], mid: ['#9fb7db', '#5c6b88'] },
  mor: { acc: ['#7050a4', '#c3abef'], on: ['#ffffff', '#26222c'], soft: ['#efecf5', '#322b37'], mid: ['#bdafd5', '#716387'] },
  kiremit: { acc: ['#9a4a1b', '#eea77c'], on: ['#ffffff', '#2c221c'], soft: ['#f4ebe6', '#382a25'], mid: ['#d1ac96', '#87604b'] },
  siyah: { acc: ['#2b302e', '#dcdedd'], on: ['#ffffff', '#292929'], soft: ['#e8e8e8', '#353234'], mid: ['#9da09f', '#7e7d7d'] },
};
export type Theme = Record<keyof typeof BASE | keyof Accent, Hex> & { dark: boolean };

export function themeOf(color: ColorName, dark: boolean): Theme {
  const i = dark ? 1 : 0;
  const all: Record<string, Pair> = { ...BASE, ...COLORS[color] };
  return { ...Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v[i]])), dark } as Theme;
}
export const isDark = (mode: ModeName, device: boolean) => (mode ? mode === 'koyu' : device);
