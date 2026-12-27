import { APP_ID } from './codec';

/** Şifreli yedek dosyası: anahtar kişinin yazdığı şifreden (PBKDF2, SHA-256), içerik AES-GCM ile. */
export type Sealed = { tuz: string; iv: string; veri: string; tur: number };
export const ROUNDS = 200_000;
export const SECRET_MIN = 6;
const VERSION = 1;

export const wrap = (s: Sealed) => JSON.stringify({ uygulama: APP_ID, sifreli: VERSION, ...s });
/** Dosya şifreli bir yedekse içindekiler, değilse null. */
export function unwrap(raw: string): Sealed | null {
  try {
    const j = JSON.parse(raw) as Record<string, unknown>;
    if (j.uygulama !== APP_ID || j.sifreli !== VERSION) return null;
    const { tuz, iv, veri, tur } = j;
    if (typeof tuz !== 'string' || typeof iv !== 'string' || typeof veri !== 'string') return null;
    /* Dosyadaki sayı telefonu dakikalarca kilitleyemesin. */
    if (typeof tur !== 'number' || tur < 1000 || tur > 2_000_000) return null;
    return { tuz, iv, veri, tur };
  } catch {
    return null;
  }
}
