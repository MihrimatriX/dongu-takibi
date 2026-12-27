import { requireOptionalNativeModule } from 'expo';
import { ROUNDS, type Sealed } from '../core/secret';

/* Kaynağı: modules/dosya. Telefonun kendi şifreleme kitaplığını kullanır. */
const native = requireOptionalNativeModule<{
  sifrele(metin: string, sifre: string, tur: number): Promise<Omit<Sealed, 'tur'>>;
  coz(veri: string, sifre: string, tuz: string, iv: string, tur: number): Promise<string | null>;
}>('Dosya');

export const canSeal = !!native;
export async function seal(text: string, secret: string): Promise<Sealed> {
  if (!native) throw new Error('şifreleme yok');
  return { ...(await native.sifrele(text, secret, ROUNDS)), tur: ROUNDS };
}
/** Şifre yanlışsa ya da dosya bozuksa null. */
export const unseal = async (s: Sealed, secret: string): Promise<string | null> =>
  native ? native.coz(s.veri, secret, s.tuz, s.iv, s.tur) : null;
