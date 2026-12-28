import { ROUNDS, type Sealed } from '../core/secret';

/** Tarayıcıda deneme için; telefondaki ile aynı dosyayı üretir. Testler de bunu kullanır. */
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const text = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join(''));
async function keyOf(secret: string, salt: Uint8Array<ArrayBuffer>, rounds: number, use: 'encrypt' | 'decrypt') {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: rounds }, raw, { name: 'AES-GCM', length: 256 }, false, [use]);
}
export const canSeal = true;
export async function seal(plain: string, secret: string): Promise<Sealed> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyOf(secret, salt, ROUNDS, 'encrypt');
  const out = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plain));
  return { tuz: text(salt), iv: text(iv), veri: text(new Uint8Array(out)), tur: ROUNDS };
}
export async function makeKey(secret: string): Promise<{ tuz: string; anahtar: string }> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  return { tuz: text(salt), anahtar: text(new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, raw, 256))) };
}
export async function lockWith(plain: string, key: string): Promise<Pick<Sealed, 'iv' | 'veri'>> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await crypto.subtle.importKey('raw', bytes(key), 'AES-GCM', false, ['encrypt']);
  return { iv: text(iv), veri: text(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, new TextEncoder().encode(plain)))) };
}
export async function unseal(s: Sealed, secret: string): Promise<string | null> {
  try {
    const key = await keyOf(secret, bytes(s.tuz), s.tur, 'decrypt');
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(s.iv) }, key, bytes(s.veri)));
  } catch {
    return null;
  }
}
