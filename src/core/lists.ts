import type { Ask, ColorName, DayLog, Energy, Flow, ListName, Many, ModeName, Mood, Move, Pain, Plan, Settings } from './types';

type Choice<T> = readonly (readonly [T, string])[];
export const FLOW: Choice<Flow> = [[0, 'Yok'], ['s', 'Leke'], [1, 'Hafif'], [2, 'Orta'], [3, 'Yoğun']];
export const PAIN: Choice<Pain> = [[0, 'Yok'], [1, 'Hafif'], [2, 'Orta'], [3, 'Şiddetli']];
export const MOOD: Choice<Mood> = [[1, 'Çok kötü'], [2, 'Kötü'], [3, 'Orta'], [4, 'İyi'], [5, 'Çok iyi']];
export const ENERGY: Choice<Energy> = [[1, 'Düşük'], [2, 'Orta'], [3, 'Yüksek']];
export const MOVE: Choice<Move> = [['her', 'Her zamanki gibi'], ['az', 'Daha az ya da farklı'], ['yok', 'Henüz hissetmedim']];

export const ASK: { [K in Ask]: { title: string; options: Choice<NonNullable<DayLog[K]>> } } = {
  f: { title: 'Kanama', options: FLOW },
  p: { title: 'Ağrı', options: PAIN },
  m: { title: 'Ruh hali', options: MOOD },
  e: { title: 'Enerji', options: ENERGY },
  h: { title: 'Bebeğin hareketleri', options: MOVE },
};
export const nameOf = <T>(list: Choice<T>, v: T) => list.find((x) => x[0] === v)?.[1] ?? '';
export const moodName = (x: number) => MOOD[Math.max(1, Math.min(5, Math.round(x))) - 1]![1];

export const SYMPTOMS = ['Baş ağrısı', 'Şişkinlik', 'Göğüs hassasiyeti', 'Sivilce', 'Uykusuzluk', 'Tatlı isteği'];
export const SYMPTOMS_PREGNANT = ['Bulantı', 'Mide yanması', 'Bel ağrısı', 'Yorgunluk', 'Sık idrara çıkma', 'Koku hassasiyeti', 'Uykusuzluk'];
export const FEELINGS = ['Mutlu', 'Sakin', 'Umutlu', 'Enerjik', 'Gergin', 'Kaygılı', 'Üzgün', 'Öfkeli', 'Hassas', 'Yalnız'];
export const FACTORS = ['Uyku', 'İş ya da okul', 'Aile', 'Arkadaşlar', 'İlişki', 'Spor', 'Dinlenme', 'Sağlık'];
/** Tekrar edenler hesabında zorlayıcı sayılan duyguların adı. */
export const HARD: Record<string, string> = { Gergin: 'Gerginlik', Kaygılı: 'Kaygı', Üzgün: 'Üzüntü', Öfkeli: 'Öfke', Hassas: 'Hassaslık', Yalnız: 'Yalnızlık' };

export const COLORS: readonly (readonly [ColorName, string])[] = [['gul', 'Gül'], ['mor', 'Mor'], ['mavi', 'Mavi'], ['yesil', 'Yeşil'], ['kiremit', 'Kiremit'], ['siyah', 'Siyah']];
export const MODES: readonly (readonly [ModeName, string])[] = [['', 'Telefona göre'], ['acik', 'Açık'], ['koyu', 'Koyu']];

/** Sınırlar: kayıt büyümesin, ekran taşmasın. */
export const LIMIT = { list: 30, label: 24, note: 300, name: 20, visits: 60, todos: 60, todo: 60, visit: 40, meds: 6, trackers: 6, unit: 10, past: 20 } as const;

/** Bugün ekranında sırası değişen ve gizlenen kartlar. */
export const CARDS = [
  ['hafta', 'Bebek bu haftalarda'], ['sira', 'Sıradaki kontroller'], ['yakin', 'Önümüzdeki günler'],
  ['ilac', 'İlaç ve vitaminler'], ['nasil', 'Bugün nasılsın?'], ['takip', 'Kendi takiplerin'],
] as const;
export type CardId = (typeof CARDS)[number][0];
export const ONLY_PREGNANT: string[] = ['hafta', 'sira', 'h'];
export const ONLY_CYCLE: string[] = ['yakin', 'evre'];
/** Kartların içinde gizlenebilen parçalar. */
export const TODAY_PARTS = [['evre', 'Döngü evresi'], ['m', 'Ruh hali sorusu'], ['p', 'Ağrı sorusu'], ['e', 'Enerji sorusu'], ['h', 'Bebeğin hareketleri sorusu']] as const;
export const ANALYSIS_PARTS = [
  ['ort', 'Ortalama ve değişkenlik'], ['gec', 'Geçmiş döngüler'], ['evr', 'Evrelere göre'], ['isi', 'Hangi gün ne hissettin?'],
  ['tak', 'Kendi takiplerin'], ['nas', 'Tahmin nasıl yapılıyor?'], ['duyTak', 'Duygu takvimi'], ['egr', 'Ruh hali, son 30 gün'],
  ['dev', 'Evrelere göre ruh hali'], ['etk', 'Neyle birlikte iyi ya da kötü?'], ['sik', 'En sık hissettiklerin'],
] as const;
export const HIDEABLE: string[] = [...CARDS, ...TODAY_PARTS, ...ANALYSIS_PARTS].map((x) => x[0]);
export const isMany = (l: ListName): Many => (l === 'duy' ? 'd' : l === 'etk' ? 'k' : 'x');

export const HIDDEN_TEXT = 'Bir hatırlatman var';
export const emptySettings = (): Settings => ({
  ad: '', renk: 'gul', tema: '', kapali: [], sira: CARDS.map((x) => x[0]),
  dogurgan: false, hormon: false,
  regl: false, gun: 2, saat: 20 * 60, uyari: false, ran: true, ruh: false, ruhSaat: 21 * 60 + 30,
  gizli: true, gizliMetin: '', wgizli: true, kurulum: false,
});
/** Olağan döngü uzunluğu; dışındakiler kendiliğinden ortalamaya katılmaz. */
export const USUAL_MIN = 15;
export const USUAL_MAX = 90;
export const emptyPlan = (): Plan => ({
  basladi: false, haric: [], dahil: [], tipik: 0,
  bel: [...SYMPTOMS], belG: [...SYMPTOMS_PREGNANT], duy: [...FEELINGS], etk: [...FACTORS],
  ilac: [], takip: [], geb: null, gebs: [], ayar: emptySettings(),
});
