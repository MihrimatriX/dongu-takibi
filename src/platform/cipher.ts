import { requireOptionalNativeModule } from 'expo';
import { ROUNDS, type Sealed } from '../core/secret';

/* Kaynağı: modules/dosya. Telefonun kendi şifreleme kitaplığını kullanır. */
const native = requireOptionalNativeModule<{
  sifrele(metin: string, sifre: string, tur: number): Promise<Omit<Sealed, 'tur'>>;
  anahtarYap(sifre: string, tur: number): Promise<Pick<Sealed, 'tuz'> & { anahtar: string }>;
  kilitle(metin: string, anahtar: string): Promise<Pick<Sealed, 'iv' | 'veri'>>;
  coz(veri: string, sifre: string, tuz: string, iv: string, tur: number): Promise<string | null>;
}>('Dosya');

export const canSeal = !!native;
const must = () => {
  if (!native) throw new Error('şifreleme yok');
  return native;
};
export const seal = async (text: string, secret: string): Promise<Sealed> => ({ ...(await must().sifrele(text, secret, ROUNDS)), tur: ROUNDS });
/** Şifreden anahtar üretir; otomatik yedek her seferinde bununla kilitlenir ve aynı şifreyle açılır. */
export const makeKey = async (secret: string) => must().anahtarYap(secret, ROUNDS);
export const lockWith = async (text: string, key: string) => must().kilitle(text, key);
/** Şifre yanlışsa ya da dosya bozuksa null. */
export const unseal = async (s: Sealed, secret: string): Promise<string | null> =>
  native ? native.coz(s.veri, secret, s.tuz, s.iv, s.tur) : null;
