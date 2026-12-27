/** Türkçe küçük harf; motorun dil desteğine bağlı kalmaz. */
export const lower = (s: string) => s.replace(/İ/g, 'i').replace(/I/g, 'ı').toLowerCase();
export const upper = (s: string) => s.replace(/i/g, 'İ').replace(/ı/g, 'I').toUpperCase();
/** Sıralanan adların ilkinden sonrakiler küçük harfle başlar: "Şişkinlik, baş ağrısı". */
export const listing = (names: string[]) => names.map((x, i) => (i ? lower(x.slice(0, 1)) + x.slice(1) : x)).join(', ');

/** Sayıyı Türkçe yazar: 1.538,2 */
export function decimal(x: number, digits = 1): string {
  const [whole = '0', part] = String(Math.round(x * 10 ** digits) / 10 ** digits).split('.');
  return whole.replace(/\B(?=(\d{3})+$)/g, '.') + (part ? `,${part}` : '');
}
/** Kişinin yazdığı sayı; virgül de nokta da olur. Sayı değilse null. */
export function readNumber(s: string): number | null {
  const x = s.trim().replace(',', '.');
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(x)) return null;
  return Number(x);
}
export const greeting = (hour: number) =>
  hour < 5 || hour > 21 ? 'İyi geceler' : hour < 11 ? 'Günaydın' : hour < 18 ? 'İyi günler' : 'İyi akşamlar';
