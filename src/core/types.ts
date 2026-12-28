/** Takvim günü: 1 Ocak 1970'ten beri geçen gün sayısı. Yaz saati ve saat dilimi bu sayıyı kaydırmaz. */
export type Day = number;

export type Flow = 's' | 0 | 1 | 2 | 3;
export type Pain = 0 | 1 | 2 | 3;
export type Mood = 1 | 2 | 3 | 4 | 5;
export type Energy = 1 | 2 | 3;
export type Move = 'her' | 'az' | 'yok';
export type Discharge = 'kuru' | 'yapis' | 'krem' | 'akici' | 'farkli';
export type Intimacy = 'yok' | 'korun' | 'acik';

/** Bir günün kaydı. Yazılmayan alan hiç bulunmaz; "yok" ile "yazılmadı" ayrı şeylerdir. */
export type DayLog = {
  /** Kanama; 's' leke. */
  f?: Flow;
  p?: Pain;
  m?: Mood;
  e?: Energy;
  /** Bebeğin hareketleri. */
  h?: Move;
  /** Akıntı ve cinsellik. */
  a?: Discharge;
  c?: Intimacy;
  /** Ölçüler: uyku (saat), su (bardak), kilo (kg), bazal ısı (°C). */
  u?: number;
  s?: number;
  w?: number;
  b?: number;
  /** Belirtiler, duygular, etkenler. */
  x?: string[];
  d?: string[];
  k?: string[];
  /** Not. */
  n?: string;
  /** O gün alınan ilaç ve vitaminler (`Med.id`). */
  t?: string[];
  /** Kişinin kendi takipleri (`Tracker.id` → değer). */
  o?: Record<string, number>;
};
export type Log = Record<Day, DayLog>;
/** Tek seçimli sorular ve birden çok seçilebilen listeler. */
export type Ask = 'f' | 'p' | 'm' | 'e' | 'h' | 'a' | 'c';
/** Sayıyla yazılan hazır ölçüler. */
export type Num = 'u' | 's' | 'w' | 'b';
export type Many = 'x' | 'd' | 'k';
export type ListName = 'bel' | 'belG' | 'duy' | 'etk';

export type Med = { id: string; ad: string; saat: number; hat: boolean };
/** `var`: oldu ya da olmadı. `sayi`: birimiyle bir değer. */
export type Tracker = { id: string; ad: string; tur: 'var' | 'sayi'; birim?: string };

export type Visit = { n: Day; ad: string };
export type Todo = { ad: string; ok: boolean };
/** Hamilelik takvimi. Hafta hesabı yalnız tahmini doğum gününden çıkar. */
export type Pregnancy = {
  dt: Day;
  /** Takvimin açıldığı gün. */
  ac: Day;
  kont: number[];
  ran: Visit[];
  liste: Todo[];
};
/** Kapatılan takvim; `son` bu dönemin son günü. */
export type PastPregnancy = Pregnancy & { son: Day };

export type ColorName = 'gul' | 'yesil' | 'mavi' | 'mor' | 'kiremit' | 'siyah';
export type ModeName = '' | 'acik' | 'koyu';
export type Settings = {
  ad: string;
  renk: ColorName;
  tema: ModeName;
  /** Gizlenen kartlar ve Bugün'deki kartların sırası. */
  kapali: string[];
  sira: string[];
  dogurgan: boolean;
  hormon: boolean;
  /** Regl hatırlatması: açık mı, kaç gün önce, hangi dakikada. */
  regl: boolean;
  gun: number;
  saat: number;
  uyari: boolean;
  ran: boolean;
  ruh: boolean;
  ruhSaat: number;
  /** Akşam sorusunun bildiriminde beş yüz çıkar. */
  hizli: boolean;
  /** Bildirimde konu yazmasın; `gizliMetin` yerine görünecek yazı. */
  gizli: boolean;
  gizliMetin: string;
  wgizli: boolean;
  /** İlk açılıştaki öneri kartı kapatıldı. */
  kurulum: boolean;
};
export type Plan = {
  /** Hazır listelerin sürümü; yeni eklenen belirtiler eski kayda bir kez katılır. */
  v: number;
  /** İlk ekran geçildi. */
  basladi: boolean;
  /** Ortalamaya katılmayan döngülerin ilk günleri. */
  haric: Day[];
  /** Uzunluğu olağan dışı olduğu halde kişinin ortalamaya kattığı döngüler. */
  dahil: Day[];
  /** Kişinin söylediği döngü uzunluğu; bilinmiyorsa 0. */
  tipik: number;
  bel: string[];
  belG: string[];
  duy: string[];
  etk: string[];
  ilac: Med[];
  takip: Tracker[];
  geb: Pregnancy | null;
  gebs: PastPregnancy[];
  ayar: Settings;
};
export type Data = { plan: Plan; log: Log };
