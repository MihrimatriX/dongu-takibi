/**
 * Yazının telefonun yazı boyutuna göre kaç kat büyüyeceği. Hesabı burada yapıyoruz, çünkü Android 14 ve sonrası büyük sayıları
 * daha az büyütüyor: satır yüksekliği yazıdan geride kalıyor ve ş ile ç harflerinin altı kesiliyordu. İkisi aynı katla büyümeli.
 * Başlıklar zaten iri olduğu için düz yazı kadar punto alır, kat kat büyümez.
 */
export const grow = (size: number, scale: number, max: number) => 1 + (Math.min(scale, max) - 1) * Math.min(1, 17 / size);
