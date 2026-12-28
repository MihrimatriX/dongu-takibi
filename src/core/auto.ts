import { iso } from './date';
import type { Day } from './types';

/**
 * Otomatik yedeğin ayarı. Yedeğe ve kaydın kendisine girmez, yalnız bu telefonda durur.
 * Şifre saklanmaz, ondan üretilen anahtar saklanır: kayıtlar zaten aynı yerde durduğu için anahtar yeni bir şey
 * açığa çıkarmaz, şifre ise başka yerde de kullanılıyor olabilir.
 */
export type Auto = {
  /** Seçilen klasörün adresi ve ekranda yazan adı. */
  uri: string;
  ad: string;
  /** Klasör telefonun kendi belleğinde; telefon kaybolursa yedek de gider. */
  telefonda: boolean;
  gun: Every;
  tuz: string;
  anahtar: string;
  tur: number;
  /** Son yedeğin günü. */
  son: Day | null;
  /** Son deneme yazılamadı. */
  hata: boolean;
};
export type Every = 1 | 7 | 30;
export const EVERY: readonly (readonly [Every, string])[] = [[1, 'Her gün'], [7, 'Haftada bir'], [30, 'Ayda bir']];
/** Klasörde kaç yedek durur. */
export const KEEP = 4;

export function decodeAuto(raw: string | null): Auto | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw) as Record<string, unknown>;
    const { uri, ad, tuz, anahtar, tur, son } = j;
    if (typeof uri !== 'string' || typeof ad !== 'string' || typeof tuz !== 'string' || typeof anahtar !== 'string' || typeof tur !== 'number') return null;
    return {
      uri, ad, tuz, anahtar, tur, telefonda: j.telefonda === true, gun: EVERY.find((x) => x[0] === j.gun)?.[0] ?? 7,
      son: typeof son === 'number' && Number.isInteger(son) ? son : null, hata: j.hata === true,
    };
  } catch {
    return null;
  }
}

/** Yedeğin sırası geldi mi. `late`: kaç gün daha beklenir. Alınamamış yedek hemen yeniden denenir. */
export const isDue = (a: Auto, T: Day, late = 0) => a.hata || a.son === null || T < a.son || T - a.son >= a.gun + late;

/**
 * Dosya adının başı. İçindeki dört harf her kurulumda değişir: aynı klasöre yazan iki telefon
 * birbirinin yedeğini ezmez, eskiler silinirken de yalnız bu kurulumun dosyaları silinir.
 */
export const prefixOf = (a: Pick<Auto, 'tuz'>) => `nar-otomatik-${a.tuz.replace(/[^a-z0-9]/gi, '').slice(0, 4).toLowerCase()}-`;
export const autoName = (a: Pick<Auto, 'tuz'>, T: Day) => `${prefixOf(a)}${iso(T)}.json`;
