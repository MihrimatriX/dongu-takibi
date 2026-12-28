import type { IconName } from './icons';
import type { Ask, ColorName, DayLog, Discharge, Energy, Flow, Intimacy, ListName, Many, ModeName, Mood, Move, Num, Pain, Plan, Settings } from './types';

type Choice<T> = readonly (readonly [T, string])[];
export const FLOW: Choice<Flow> = [[0, 'Yok'], ['s', 'Leke'], [1, 'Hafif'], [2, 'Orta'], [3, 'Yoğun']];
export const PAIN: Choice<Pain> = [[0, 'Yok'], [1, 'Hafif'], [2, 'Orta'], [3, 'Şiddetli']];
export const MOOD: Choice<Mood> = [[1, 'Çok kötü'], [2, 'Kötü'], [3, 'Orta'], [4, 'İyi'], [5, 'Çok iyi']];
export const ENERGY: Choice<Energy> = [[1, 'Düşük'], [2, 'Orta'], [3, 'Yüksek']];
export const MOVE: Choice<Move> = [['her', 'Her zamanki gibi'], ['az', 'Daha az ya da farklı'], ['yok', 'Henüz hissetmedim']];

export const DISCHARGE: Choice<Discharge> = [['kuru', 'Yok, kuru'], ['yapis', 'Yapışkan'], ['krem', 'Kremsi'], ['akici', 'Saydam, kaygan'], ['farkli', 'Farklı koku ya da renk']];
export const INTIMACY: Choice<Intimacy> = [['yok', 'Yok'], ['korun', 'Korunmalı'], ['acik', 'Korunmasız']];

export const ASK: { [K in Ask]: { title: string; options: Choice<NonNullable<DayLog[K]>> } } = {
  f: { title: 'Kanama', options: FLOW },
  p: { title: 'Ağrı', options: PAIN },
  m: { title: 'Ruh hali', options: MOOD },
  e: { title: 'Enerji', options: ENERGY },
  h: { title: 'Bebeğin hareketleri', options: MOVE },
  a: { title: 'Akıntı', options: DISCHARGE },
  c: { title: 'Cinsellik', options: INTIMACY },
};
export const nameOf = <T>(list: Choice<T>, v: T) => list.find((x) => x[0] === v)?.[1] ?? '';
export const moodName = (x: number) => MOOD[Math.max(1, Math.min(5, Math.round(x))) - 1]![1];

/** Hazır ölçüler: `step` artı ve eksinin adımı, `start` ilk dokunuşta yazılan değer. */
export const NUMS: { [K in Num]: { title: string; unit: string; icon: IconName; step: number; min: number; max: number; start: number; digits: number; hint?: string } } = {
  u: { title: 'Uyku', unit: 'saat', icon: 'uyku', step: 0.5, min: 0, max: 24, start: 8, digits: 1 },
  s: { title: 'Su', unit: 'bardak', icon: 'bardak', step: 1, min: 0, max: 40, start: 1, digits: 0 },
  w: { title: 'Kilo', unit: 'kg', icon: 'tarti', step: 0.1, min: 25, max: 300, start: 60, digits: 1 },
  b: { title: 'Bazal ısı', unit: '°C', icon: 'isi', step: 0.1, min: 34, max: 42, start: 36.5, digits: 2, hint: 'Uyanınca, yataktan kalkmadan ölçülür.' },
};
export const NUM_IDS = Object.keys(NUMS) as Num[];

/** Belirtilerin ekrandaki öbekleri; hiçbirinde olmayan kişinin kendi eklediğidir. */
export const SYMPTOM_GROUPS: readonly { title: string; icon: IconName; names: readonly string[] }[] = [
  { title: 'Ağrı', icon: 'simsek', names: ['Kramp', 'Bel ağrısı', 'Baş ağrısı', 'Göğüs hassasiyeti', 'Kas ağrısı'] },
  { title: 'Sindirim ve iştah', icon: 'kase', names: ['Şişkinlik', 'Bulantı', 'İshal', 'Kabızlık', 'Mide yanması', 'Tatlı isteği', 'İştah artışı'] },
  { title: 'Cilt', icon: 'isilti', names: ['Sivilce', 'Yağlı cilt', 'Kuru cilt'] },
  { title: 'Genel', icon: 'kisi', names: ['Yorgunluk', 'Uykusuzluk', 'Baş dönmesi', 'Sıcak basması', 'Ödem', 'Sık idrara çıkma', 'Koku hassasiyeti'] },
];
const OLD_SYMPTOMS = ['Baş ağrısı', 'Şişkinlik', 'Göğüs hassasiyeti', 'Sivilce', 'Uykusuzluk', 'Tatlı isteği'];
/** İkinci sürümle gelenler. */
export const NEW_SYMPTOMS = ['Kramp', 'Bel ağrısı', 'Yorgunluk', 'Kas ağrısı', 'Bulantı', 'İshal', 'Kabızlık', 'İştah artışı', 'Yağlı cilt', 'Kuru cilt', 'Baş dönmesi', 'Sıcak basması', 'Ödem'];
export const NEW_PREGNANT = ['Baş ağrısı', 'Kabızlık', 'Kramp', 'Baş dönmesi', 'Ödem'];
export const SYMPTOMS = [...OLD_SYMPTOMS, ...NEW_SYMPTOMS];
export const SYMPTOMS_PREGNANT = ['Bulantı', 'Mide yanması', 'Bel ağrısı', 'Yorgunluk', 'Sık idrara çıkma', 'Koku hassasiyeti', 'Uykusuzluk', ...NEW_PREGNANT];
export const LISTS_VERSION = 2;
export const FEELINGS = ['Mutlu', 'Sakin', 'Umutlu', 'Enerjik', 'Gergin', 'Kaygılı', 'Üzgün', 'Öfkeli', 'Hassas', 'Yalnız'];
export const FACTORS = ['Uyku', 'İş ya da okul', 'Aile', 'Arkadaşlar', 'İlişki', 'Spor', 'Dinlenme', 'Sağlık'];
/** Tekrar edenler hesabında zorlayıcı sayılan duyguların adı. */
export const HARD: Record<string, string> = { Gergin: 'Gerginlik', Kaygılı: 'Kaygı', Üzgün: 'Üzüntü', Öfkeli: 'Öfke', Hassas: 'Hassaslık', Yalnız: 'Yalnızlık' };

export const COLORS: readonly (readonly [ColorName, string])[] = [['gul', 'Gül'], ['mor', 'Mor'], ['mavi', 'Mavi'], ['yesil', 'Yeşil'], ['kiremit', 'Kiremit'], ['siyah', 'Siyah']];
export const MODES: readonly (readonly [ModeName, string])[] = [['', 'Otomatik'], ['acik', 'Aydınlık'], ['koyu', 'Karanlık']];

/** Sınırlar: kayıt büyümesin, ekran taşmasın. */
export const LIMIT = { list: 30, label: 24, note: 300, name: 20, visits: 60, todos: 60, todo: 60, visit: 40, meds: 6, trackers: 6, unit: 10, past: 20 } as const;

/** Bugün ekranında sırası değişen ve gizlenen kartlar. */
export const CARDS = [
  ['hafta', 'Bebek bu haftalarda'], ['sira', 'Sıradaki kontroller'], ['oneri', 'Bugün için'], ['nasil', 'Bugün nasılsın?'], ['olcu', 'Günün ölçüleri'],
  ['yakin', 'Önümüzdeki günler'], ['gecen', 'Önceki döngülerinde bugün'], ['ilac', 'İlaç ve vitaminler'], ['takip', 'Kendi takiplerin'],
] as const;
export type CardId = (typeof CARDS)[number][0];
export const ONLY_PREGNANT: string[] = ['hafta', 'sira', 'h'];
export const ONLY_CYCLE: string[] = ['yakin', 'gecen', 'evre', 'serit'];
/** Kartların içinde gizlenebilen parçalar. */
export const TODAY_PARTS = [
  ['serit', 'Hafta şeridi'], ['evre', 'Döngü evresi'], ['m', 'Ruh hali'], ['p', 'Ağrı'], ['e', 'Enerji'], ['h', 'Bebeğin hareketleri'],
  ['a', 'Akıntı'], ['c', 'Cinsellik'], ['u', 'Uyku'], ['s', 'Su'], ['w', 'Kilo'], ['b', 'Bazal ısı'],
] as const;
export const ANALYSIS_PARTS = [
  ['kar', 'Döngü karnesi'], ['kry', 'Kayıt düzenin'], ['krs', 'Bu döngü ve geçen döngü'], ['ort', 'Ortalama ve değişkenlik'], ['gec', 'Geçmiş döngüler'], ['evr', 'Evrelere göre'], ['isi', 'Hangi gün ne hissettin?'],
  ['blr', 'Belirtilerin'], ['olg', 'Ölçülerin'], ['tak', 'Kendi takiplerin'], ['nas', 'Tahmin nasıl yapılıyor?'], ['duyTak', 'Duygu takvimi'], ['egr', 'Ruh hali, son 30 gün'],
  ['dev', 'Evrelere göre ruh hali'], ['etk', 'Neyle birlikte iyi ya da kötü?'], ['sik', 'En sık hissettiklerin'],
] as const;
export const HIDEABLE: string[] = [...CARDS, ...TODAY_PARTS, ...ANALYSIS_PARTS].map((x) => x[0]);
export const isMany = (l: ListName): Many => (l === 'duy' ? 'd' : l === 'etk' ? 'k' : 'x');

export const HIDDEN_TEXT = 'Bir hatırlatman var';
export const emptySettings = (): Settings => ({
  ad: '', renk: 'gul', tema: '', kapali: [], sira: CARDS.map((x) => x[0]),
  dogurgan: false, hormon: false,
  regl: false, gun: 2, saat: 20 * 60, uyari: false, ran: true, ruh: false, ruhSaat: 21 * 60 + 30, hizli: false,
  gizli: true, gizliMetin: '', wgizli: true, kurulum: false,
});
/** Olağan döngü uzunluğu; dışındakiler kendiliğinden ortalamaya katılmaz. */
export const USUAL_MIN = 15;
export const USUAL_MAX = 90;
export const emptyPlan = (): Plan => ({
  v: LISTS_VERSION, basladi: false, haric: [], dahil: [], tipik: 0,
  bel: [...SYMPTOMS], belG: [...SYMPTOMS_PREGNANT], duy: [...FEELINGS], etk: [...FACTORS],
  ilac: [], takip: [], geb: null, gebs: [], ayar: emptySettings(),
});
