/*
 * Ekran kilidi. Kayıtların yanında ayrı bir anahtarda durur, yedeğe girmez.
 * Şifre ekranı kilitler; telefondaki kaydı şifrelemez.
 */
export type Lock = {
  /** Şifrenin tuzu ve özeti; şifre yoksa ikisi de boş. */
  tuz: string;
  ozet: string;
  /** Parmak izi ya da yüzle de açılsın. */
  bio: boolean;
  /** Uygulamadan çıkınca kaç dakika sonra kilitlensin. */
  sure: number;
  /** Son uygulamalarda ve ekran görüntüsünde içerik görünmesin. */
  perde: boolean;
  yanlis: number;
  /** Yeni deneme için beklenecek an (ms). */
  bekle: number;
};
export const PIN_LENGTH = 4;
export const DELAYS: readonly (readonly [number, string])[] = [[0, 'Hemen'], [1, '1 dakika'], [5, '5 dakika']];
export const noLock = (): Lock => ({ tuz: '', ozet: '', bio: false, sure: 0, perde: false, yanlis: 0, bekle: 0 });
export const hasPin = (l: Lock) => !!l.ozet;

/** Bu kadar yanlıştan sonra her yeni yanlışta beklenir. */
const FREE = 5;
const WAITS = [30, 60, 300, 900];
export function afterWrong(l: Lock, now: number): Lock {
  const yanlis = l.yanlis + 1;
  const wait = yanlis < FREE ? 0 : WAITS[Math.min(WAITS.length - 1, yanlis - FREE)]!;
  return { ...l, yanlis, bekle: wait ? now + wait * 1000 : 0 };
}
/** Kalan bekleme, saniye. Telefonun saati geri alınmışsa en uzun beklemeyi aşmaz. */
export const waitLeft = (l: Lock, now: number) => Math.max(0, Math.min(WAITS.at(-1)!, Math.ceil((l.bekle - now) / 1000)));
export const waitText = (s: number) => (s < 60 ? `${s} saniye` : `${Math.ceil(s / 60)} dakika`);
export const afterRight = (l: Lock): Lock => (l.yanlis || l.bekle ? { ...l, yanlis: 0, bekle: 0 } : l);
/** Uygulama `gone` ms arkada kaldıktan sonra kilitlensin mi. */
export const shouldLock = (l: Lock, gone: number) => hasPin(l) && (gone < 0 || gone >= l.sure * 60_000);

export function decodeLock(raw: string | null): Lock {
  const out = noLock();
  if (!raw) return out;
  try {
    const x = JSON.parse(raw) as Partial<Record<keyof Lock, unknown>>;
    out.perde = x.perde === true;
    if (typeof x.tuz !== 'string' || typeof x.ozet !== 'string' || !x.tuz || !x.ozet) return out;
    const count = (v: unknown) => (typeof v === 'number' && v >= 0 && Number.isFinite(v) ? v : 0);
    return {
      ...out, tuz: x.tuz, ozet: x.ozet, bio: x.bio === true,
      sure: DELAYS.some((d) => d[0] === x.sure) ? (x.sure as number) : 0, yanlis: count(x.yanlis), bekle: count(x.bekle),
    };
  } catch {
    return out;
  }
}
export const encodeLock = (l: Lock) => JSON.stringify(l);
