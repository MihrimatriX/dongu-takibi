import type { PhaseId } from './cycle';
import type { IconName } from './icons';
import { lower } from './text';
import type { Day } from './types';

/*
 * Rehber yazıları uygulamanın içindedir, internet gerekmez. Rakamlar `src` içindeki sayfalardan alındı
 * (NHS sayfaları Aralık 2026'da okundu). Yazılar bilgi verir; teşhis koymaz, ilaç ve doz önermez.
 */
export type GroupId = 'dongu' | 'regl' | 'beden' | 'saglik' | 'hamile' | 'nar';
export const GUIDE_GROUPS: readonly (readonly [GroupId, string])[] = [
  ['dongu', 'Döngünü tanı'], ['regl', 'Regl günleri'], ['beden', 'Bedenin ve ruh halin'], ['saglik', 'Ne zaman danışmalı?'], ['hamile', 'Hamilelik'], ['nar', 'Nar nasıl çalışır?'],
];
export type Article = {
  id: string; group: GroupId; icon: IconName; title: string; lead: string;
  parts: readonly { h?: string; p?: string; list?: readonly string[] }[];
  /** Öne çıkan uyarı. */
  note?: string;
  src?: readonly string[];
  see?: readonly string[];
};
const NHS = (x: string) => `NHS, ${x}`;

export const ARTICLES: readonly Article[] = [
  {
    id: 'dongu', group: 'dongu', icon: 'dongu', title: 'Döngü nedir, nasıl sayılır?', lead: 'Bir reglin ilk gününden sonrakinin ilk gününe kadar.',
    parts: [
      { p: 'Döngü, reglin başladığı gün 1 sayılarak başlar ve bir sonraki reglin başlamasından bir gün önce biter. Regl günleri de döngünün içindedir.' },
      { h: 'Kaç gün sürer?', p: 'Ortalaması 28 gün dolayındadır ama 21 ile 35 gün arası olağan kabul edilir. Her ay birkaç gün oynaması da olağandır.' },
      { h: 'Neden saymalı?', p: 'Birkaç döngü yazınca kendi düzenini görürsün: reglin ne zaman gelebileceğini, hangi günlerde yorulduğunu, hangi belirtinin yinelediğini. Bir değişiklik olduğunda da bunu fark etmek kolaylaşır.' },
      { h: 'Leke sayılır mı?', p: 'Hayır. Regl, gerçek kanamanın başladığı gün başlar. Birkaç damlalık lekeyi “Leke” olarak yaz; Nar onu reglin ilk günü saymaz.' },
    ],
    src: [NHS('Periods')], see: ['evreler', 'duzensiz', 'tahmin'],
  },
  {
    id: 'evreler', group: 'dongu', icon: 'hilal', title: 'Döngünün dört evresi', lead: 'Hormonlar ay boyunca yükselir ve düşer.',
    parts: [
      { h: 'Regl evresi', p: 'Rahmin iç zarı dökülür, kanama olur. Östrojen ve progesteron düşüktür. Kramp ve yorgunluk en çok bu günlerde görülür.' },
      { h: 'Foliküler evre', p: 'Regl bittikten sonra östrojen yükselir, yumurtalık yeni bir yumurta hazırlar. Pek çok kişi bu günlerde kendini daha dinç hisseder.' },
      { h: 'Yumurtlama', p: 'Yumurta salınır. Genelde sonraki reglden 10 ile 16 gün önce olur. Akıntı bu günlerde daha saydam ve ıslak olabilir.' },
      { h: 'Luteal evre', p: 'Progesteron yükselir, hamilelik olmazsa regle doğru iki hormon da düşer. Şişkinlik, göğüslerde hassasiyet ve ruh halinde dalgalanma en çok bu dönemde olur.' },
      { p: 'Evrelerin süresi kişiden kişiye değişir. Nar evreleri takvimden tahmin eder, hormonlarını ölçmez.' },
    ],
    src: [NHS('Periods'), NHS('Periods and fertility in the menstrual cycle')], see: ['dogurgan', 'pms'],
  },
  {
    id: 'dogurgan', group: 'dongu', icon: 'filiz', title: 'Yumurtlama ve doğurgan günler', lead: 'Takvim bir fikir verir, kesin günü söylemez.',
    parts: [
      { p: 'Yumurtlama genelde sonraki reglden 10 ile 16 gün önce olur. 28 günlük düzenli bir döngüde bu, 14. gün dolayıdır.' },
      { p: 'Sperm bedende 7 güne kadar canlı kalabilir. Bu yüzden yumurtlamadan önceki günler de doğurgandır.' },
      { h: 'Bedenin ne söyler?', p: 'Yumurtlama yaklaşırken akıntı genelde daha saydam, ıslak ve kaygan olur. Akıntını ve bazal ısını yazarsan birkaç döngü sonra kendi düzenini görebilirsin.' },
      { h: 'Hamile kalmak istiyorsan', p: 'Doğurgan günleri Takvim’de açabilirsin. Döngün düzensizse ve bir süredir deniyorsan bir sağlık uzmanına danış.' },
    ],
    note: 'Takvim bir korunma yöntemi değildir. Hamilelik istemiyorsan korunma için bir sağlık uzmanına danış.',
    src: [NHS('Periods and fertility in the menstrual cycle'), NHS('Trying to get pregnant')], see: ['akinti', 'evreler'],
  },
  {
    id: 'duzensiz', group: 'dongu', icon: 'analiz', title: 'Döngüm düzensiz mi?', lead: 'Birkaç günlük oynama düzensizlik sayılmaz.',
    parts: [
      { p: 'İki regl arası 21 günden kısa ya da 35 günden uzunsa döngü düzensiz sayılır. Aradaki süre her seferinde çok değişiyorsa da öyle.' },
      { h: 'Ne zaman sık görülür?', list: ['Regl olmaya yeni başlandığında', 'Menopoza yaklaşırken', 'Hormonlu bir korunma yöntemi kullanırken', 'Çok kilo alıp verince', 'Stresli ya da çok yorucu dönemlerde'] },
      { h: 'Bir sağlık uzmanına danış', list: ['Döngün düzensizleştiyse', 'Reglin 7 günden uzun sürüyorsa', 'İki regl arasında kanaman oluyorsa', 'Düzensizliğe kilo değişimi, yorgunluk, tüylenme ya da ciltte değişiklik eşlik ediyorsa', 'Hamile kalmakta zorlanıyorsan'] },
      { p: 'Giderken Ayarlar’daki “Doktor için özet”i yanına al. Son döngülerin ve belirtilerin tek sayfada görünür.' },
    ],
    src: [NHS('Irregular periods')], see: ['gecikme', 'danis'],
  },
  {
    id: 'ilk', group: 'dongu', icon: 'filiz', title: 'İlk regl ve ilk yıllar', lead: 'Başta düzensiz olması beklenen bir şey.',
    parts: [
      { p: 'Regl genelde 12 yaş dolayında başlar, daha erken ya da geç de olabilir. İlk yıllarda arası bazen uzar, bazen kısalır. Çoğu kişide 16 ile 18 yaşına doğru düzene girer.' },
      { h: 'Çantanda bulunsun', list: ['İki üç ped', 'Yedek bir iç çamaşırı', 'Küçük bir torba ve mendil'] },
      { p: '15 yaşına gelindiği halde regl başlamadıysa bir sağlık uzmanına danışmak iyi olur.' },
      { p: 'Sorularını güvendiğin bir yetişkinle ya da okulundaki sağlık görevlisiyle konuşabilirsin. Utanılacak bir şey yok.' },
    ],
    src: [NHS('Periods'), NHS('Missed or late periods')], see: ['dongu', 'urunler'],
  },
  {
    id: 'kanama', group: 'regl', icon: 'damla', title: 'Ne kadar kanama olağan?', lead: '2 ile 7 gün, toplam birkaç yemek kaşığı.',
    parts: [
      { p: 'Regl 2 ile 7 gün sürer, çoğu kişide 5 gün dolayındadır. İlk iki gün genelde en yoğun olanıdır.' },
      { p: 'Bir reglde kaybedilen kan yaklaşık 20 ile 90 mililitredir; bu 1 ile 5 yemek kaşığı eder. Göze daha çok görünebilir.' },
      { h: 'Rengi değişir', p: 'Parlak kırmızıdan kahverengiye kadar değişmesi olağandır. Kan bedende bekledikçe koyulaşır, o yüzden başta ve sonda kahverengi görünebilir.' },
    ],
    src: [NHS('Periods')], see: ['yogun', 'urunler'],
  },
  {
    id: 'yogun', group: 'regl', icon: 'damla', title: 'Kanamam çok mu yoğun?', lead: 'Günlük hayatını engelliyorsa evet.',
    parts: [
      { h: 'Yoğun kanamanın işaretleri', list: ['Pedi ya da tamponu 1–2 saatte bir değiştirmek', 'İki ürünü birlikte kullanmak zorunda kalmak', 'Reglin 7 günden uzun sürmesi', '2,5 santimetreden büyük pıhtılar', 'Kıyafete ya da yatağa taşması', 'Bu yüzden işten, okuldan ya da spordan geri kalmak', 'Sık sık yorgun ya da nefes darlığı içinde olmak'] },
      { p: 'Bunlardan biri sana uyuyorsa bir sağlık uzmanına danış. Nedeni çoğu zaman bulunur ve tedavi edilebilir.' },
      { p: 'Kanamayı “Yoğun” diye işaretlediğin günler doktor özetine ve analizlere yansır.' },
    ],
    src: [NHS('Heavy periods')], see: ['kanama', 'danis'],
  },
  {
    id: 'agri', group: 'regl', icon: 'simsek', title: 'Regl ağrısına ne iyi gelir?', lead: 'Sıcaklık, hafif hareket ve masaj.',
    parts: [
      { p: 'Regl ağrısı genelde karında başlar, bele ve bacaklara yayılabilir. Çoğu zaman 3 güne kadar sürer.' },
      { h: 'Deneyebileceklerin', list: ['Karnına havluya sarılı bir sıcak su torbası koymak', 'Ilık bir duş ya da banyo', 'Karnını ve belini yavaşça ovmak', 'Yürüyüş, yüzme, yoga ya da bisiklet gibi hafif hareketler', 'Alkolü azaltmak, sigara içmemek'] },
      { p: 'Ağrı kesici kullanacaksan hangisinin sana uygun olduğunu eczacına ya da doktoruna sor.' },
      { h: 'Bir sağlık uzmanına danış', list: ['Ağrı giderek artıyorsa', 'Günlük işlerini yapmanı engelliyorsa', 'İlişkide, idrarda ya da dışkılamada ağrın oluyorsa', 'İki regl arasında kanaman varsa'] },
    ],
    note: 'Ağrı çok şiddetliyse ya da her zamankinden kötüyse ve ağrı kesiciye rağmen geçmiyorsa bekleme, hemen bir sağlık kuruluşuna başvur.',
    src: [NHS('Period pain')], see: ['hareket', 'danis'],
  },
  {
    id: 'urunler', group: 'regl', icon: 'kalkan', title: 'Ped, tampon ve regl kabı', lead: 'Hangisi rahat geliyorsa o. Süresini aşma.',
    parts: [
      { h: 'Ped ve regl külodu', p: 'İç çamaşırına yerleşir ya da onun yerine giyilir. Başlamak için en kolayıdır.' },
      { h: 'Tampon', p: 'Vajinaya yerleştirilir. Akışına uyan en az emici olanı seç ve kutusunda yazandan uzun tutma. Yenisini takmadan eskisini çıkardığından emin ol.' },
      { h: 'Regl kabı', p: 'Yıkanıp yeniden kullanılır. Temizliği ve ne kadar kalabileceği için kendi yönergesine uy.' },
      { h: 'Toksik şok sendromu', p: 'Çok seyrek görülür ama acildir. Tampon ya da kap kullanırken birden ateş, kas ağrısı, zımpara gibi döküntü, kusma, ishal ya da baş dönmesi olursa ürünü çıkar ve hemen bir sağlık kuruluşuna git. Tampon ya da kap kullandığını söyle.' },
    ],
    note: 'Bilinç bulanıklığı, nefes darlığı ya da basınca solmayan döküntü varsa 112’yi ara.',
    src: [NHS('Toxic shock syndrome')], see: ['kanama', 'yogun'],
  },
  {
    id: 'pms', group: 'beden', icon: 'yuz', title: 'PMS: regl öncesi günler', lead: 'Regl yaklaşırken beden de ruh hali de değişebilir.',
    parts: [
      { p: 'Pek çok kişi regl öncesindeki günlerde bir şeylerin değiştiğini fark eder. Regl başlayınca genelde geçer.' },
      { h: 'Sık görülenler', list: ['Ruh halinde dalgalanma, gerginlik, kaygı', 'Yorgunluk ya da uyku düzeninin bozulması', 'Şişkinlik ve kramp', 'Göğüslerde hassasiyet', 'Baş ağrısı', 'Sivilce, yağlanan saç', 'İştahın değişmesi, tatlı isteği'] },
      { h: 'İyi gelebilecekler', list: ['Düzenli hareket', 'Yeterli uyku', 'Az az, sık sık yemek', 'Yoga ya da meditasyon', 'Alkolü azaltmak, sigara içmemek'] },
      { h: 'En az iki döngü yaz', p: 'Belirtilerini iki döngü boyunca yazarsan hangi günlere denk geldiğini görürsün. Nar bunu “Önümüzdeki günler” kartında önceden de hatırlatır.' },
    ],
    src: [NHS('Premenstrual syndrome (PMS)')], see: ['pmdd', 'hareket', 'evreler'],
  },
  {
    id: 'pmdd', group: 'beden', icon: 'kalp', title: 'Regl öncesi çok zor geçiyorsa', lead: 'PMDD, PMS’nin çok daha ağır hali.',
    parts: [
      { p: 'Regl öncesinde ruh halin işini, okulunu ya da ilişkilerini sürdürmeni zorlaştıracak kadar bozuluyorsa bu PMDD olabilir. Senin zayıflığın değildir ve tedavisi vardır.' },
      { p: 'Belirtilerini birkaç döngü yazıp bir sağlık uzmanına götür. “Evrelere göre ruh halin” grafiği konuşmaya başlamayı kolaylaştırır.' },
    ],
    note: 'Kendine zarar vermeyi düşünüyorsan yalnız kalma. Hemen 112’yi ara ya da güvendiğin birine haber ver.',
    src: [NHS('Premenstrual syndrome (PMS)')], see: ['pms', 'danis'],
  },
  {
    id: 'akinti', group: 'beden', icon: 'damla', title: 'Akıntı ne söyler?', lead: 'Saydam ya da beyaz ve kokusuzsa olağandır.',
    parts: [
      { p: 'Akıntı vajinanın kendini temiz ve nemli tutma yoludur. Olağan akıntı saydam ya da beyazdır, güçlü bir kokusu yoktur; bazen yoğun ve yapışkan, bazen kaygan ve ıslak olur.' },
      { p: 'Yumurtlama dolayında daha saydam ve ıslak olur. Hamilelikte, cinsel yönden etkin olunan dönemlerde ve doğum kontrol yöntemi kullanırken artabilir.' },
      { h: 'Bir sağlık uzmanına danış', list: ['Rengi, kokusu ya da kıvamı değiştiyse', 'Her zamankinden çoksa', 'Kaşıntı ya da yanma varsa', 'İdrar yaparken ya da kasıklarında ağrı varsa', 'İki regl arasında ya da ilişkiden sonra kanaman oluyorsa'] },
      { p: 'Vajinanın içini yıkamana gerek yoktur; dışını su ile yıkaman yeter.' },
    ],
    src: [NHS('Vaginal discharge')], see: ['dogurgan', 'danis'],
  },
  {
    id: 'hareket', group: 'beden', icon: 'alev', title: 'Hareket, uyku ve yemek', lead: 'Küçük alışkanlıklar, zor günleri hafifletebilir.',
    parts: [
      { h: 'Hareket', p: 'Regl günlerinde spor yapmanın bir sakıncası yoktur. Yürüyüş, yüzme, yoga gibi hafif hareketler ağrıya da iyi gelebilir. Canın istemiyorsa dinlenmek de olur.' },
      { h: 'Uyku', p: 'Regl öncesinde uykun bozulabilir. Aynı saatlerde yatıp kalkmak işe yarar. Uykunu yazarsan ay içinde nasıl değiştiğini Analiz’de görürsün.' },
      { h: 'Yemek', p: 'Uzun süre aç kalmak yerine iki üç saatte bir, az az yemek regl öncesi günlerde iyi gelebilir.' },
    ],
    src: [NHS('Period pain'), NHS('Premenstrual syndrome (PMS)')], see: ['agri', 'pms'],
  },
  {
    id: 'gecikme', group: 'saglik', icon: 'takvim', title: 'Reglim gecikti', lead: 'Birkaç gün oynaması olağan.',
    parts: [
      { h: 'Hamilelik ihtimali varsa', p: 'Bir hamilelik testi yap. Sonuç negatif çıktı ama reglin yine gelmediyse testi birkaç gün sonra yinele.' },
      { h: 'Başka nedenler', list: ['Stres', 'Kilo almak ya da vermek', 'Çok yoğun spor', 'Hormonlu korunma yöntemleri', 'Menopoza yaklaşmak'] },
      { h: 'Bir sağlık uzmanına danış', list: ['Üst üste üç regl gelmediyse', 'Gecikmeye kilo değişimi, yorgunluk, tüylenme ya da ciltte değişiklik eşlik ediyorsa', 'Döngün eskiden düzenliyken bozulduysa'] },
    ],
    src: [NHS('Missed or late periods')], see: ['duzensiz', 'danis'],
  },
  {
    id: 'danis', group: 'saglik', icon: 'uyari', title: 'Ne zaman bir sağlık uzmanına danışmalıyım?', lead: 'Kısa bir liste.',
    parts: [
      { list: ['Reglin 7 günden uzun sürüyorsa', 'Pedi ya da tamponu 1–2 saatte bir değiştiriyorsan', 'İki regl arasında ya da ilişkiden sonra kanaman oluyorsa', 'Ağrı günlük işlerini engelliyorsa', 'Döngün hep 21 günden kısa ya da 35 günden uzunsa', 'Üst üste üç regl gelmediyse', 'Akıntının rengi, kokusu ya da kıvamı değiştiyse', 'Düşük ruh halin iki haftadan uzun sürüyorsa'] },
      { h: 'Yanında ne götür?', p: 'Ayarlar’dan “Doktor için özet”i PDF olarak kaydet. Son döngülerin, belirtilerin ve ilaçların tek sayfada durur; notların eklenmez.' },
    ],
    note: 'Çok şiddetli ağrı, bayılma ya da durmayan yoğun kanamada bekleme, 112’yi ara.',
    src: [NHS('Heavy periods'), NHS('Irregular periods'), NHS('Period pain'), NHS('Missed or late periods')], see: ['yogun', 'agri', 'akinti'],
  },
  {
    id: 'kontroller', group: 'hamile', icon: 'takvim', title: 'Hamilelikte kontroller', lead: 'En az dört izlem önerilir.',
    parts: [
      { p: 'Sağlık Bakanlığı rehberi hamilelik boyunca en az dört kontrol önerir:' },
      { list: ['1. kontrol: ilk 14 hafta içinde', '2. kontrol: 18 ile 24. haftalar arasında', '3. kontrol: 24 ile 28. haftalar arasında', '4. kontrol: 36 ile 38. haftalar arasında'] },
      { p: 'Doktorun durumuna göre daha sık çağırabilir. Hamilelik takvimini açınca bu aralıklar Takvim’de görünür, randevularını da ekleyebilirsin.' },
    ],
    src: ['Sağlık Bakanlığı, Doğum Öncesi Bakım Yönetim Rehberi (2018)'], see: ['acil'],
  },
  {
    id: 'acil', group: 'hamile', icon: 'uyari', title: 'Hamilelikte hemen aranacak durumlar', lead: 'Bunlarda ertesi günü bekleme.',
    parts: [
      { list: ['Vajinal kanama', 'Suyun gelmesi', 'Bebeğin hareketlerinin azalması', 'Şiddetli baş ağrısı ya da bulanık görme', 'Yüzde, ellerde ya da bacaklarda şişme', 'Karın ağrısı', 'Ateş', 'Şiddetli bulantı ve kusma', 'Zor ya da sık nefes alma', 'Havale (nöbet) geçirme'] },
      { p: 'Doktorunu ya da ebeni hemen ara, ulaşamazsan en yakın hastaneye git.' },
    ],
    note: 'Acilse 112’yi ara.',
    src: ['Sağlık Bakanlığı, Doğum Öncesi Bakım Yönetim Rehberi (2018)'], see: ['kontroller'],
  },
  {
    id: 'tahmin', group: 'nar', icon: 'bugun', title: 'Nar tahmini nasıl yapıyor?', lead: 'Yalnız senin geçmişine bakarak.',
    parts: [
      { p: 'Son reglinin ilk gününe ortalama döngü uzunluğun eklenir. Ortalama, son on iki döngünden hesaplanır.' },
      { h: 'Üç döngü dolana kadar', p: 'Söylediğin süre kullanılır. Söylemediysen ilk döngülerinin ortalaması, daha tamamlanan döngü yoksa 28 gün alınır. Bu tahmin “kaba” diye işaretlenir, kayıt ekledikçe sana göre düzelir.' },
      { h: 'Neden bir aralık?', p: 'Döngülerin ne kadar oynuyorsa aralık o kadar genişler. Tek bir gün söylemek yanıltıcı olurdu.' },
      { h: 'Olağan dışı döngüler', p: 'Çok uzun ya da çok kısa görünen döngüler ortalamaya kendiliğinden girmez. Analiz’deki “Geçmiş döngüler”den sen katıp çıkarabilirsin.' },
    ],
    see: ['dongu', 'gizlilik'],
  },
  {
    id: 'gizlilik', group: 'nar', icon: 'kilit', title: 'Kayıtların nerede duruyor?', lead: 'Yalnız bu telefonda.',
    parts: [
      { p: 'Nar’ın internet izni yok. Android, izni olmayan bir uygulamanın internete bağlanmasına izin vermez; bu yüzden kayıtların bir yere gitmez. Hesap, reklam ve ölçüm de yok.' },
      { h: 'Kayıtların kaybolmasın', p: 'Ayarlar’daki otomatik yedek, kayıtlarını şifreleyip seçtiğin klasöre kendisi yazar. Klasör telefonun içindeyse ara sıra dışarıya da bir kopya al.' },
      { h: 'Telefonu değiştirirken', p: 'Ayarlar’dan yedek al, dosyayı yeni telefona taşı ve “Yedekten geri yükle” de. Yedeğe şifre koyabilirsin; şifreyi unutursan açılamaz.' },
      { h: 'Yanındakilerden gizlemek için', list: ['4 haneli şifre ya da parmak izi', 'Son uygulamalarda ekranı gizleme', 'Bildirimde konu yazmama', 'Widget’larda yalnız sayı gösterme'] },
    ],
    see: ['tahmin'],
  },
];
export const articleOf = (id: string) => ARTICLES.find((a) => a.id === id);
export const articleText = (a: Article) => [a.title, a.lead, a.note, ...a.parts.flatMap((p) => [p.h, p.p, ...(p.list ?? [])])].filter(Boolean).join(' ');
export function searchGuide(q: string): Article[] {
  const words = lower(q.trim()).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const rank = (a: Article) => (words.every((w) => lower(`${a.title} ${a.lead}`).includes(w)) ? 0 : 1);
  return ARTICLES.filter((a) => { const t = lower(articleText(a)); return words.every((w) => t.includes(w)); }).sort((a, b) => rank(a) - rank(b));
}

export type Tip = { icon: IconName; title: string; text: string; article: string };
const tip = (icon: IconName, title: string, text: string, article: string): Tip => ({ icon, title, text, article });
/** Evreye göre günün önerisi; her gün sıradaki gelir. */
export const TIPS: Record<PhaseId | 'her' | 'geb' | 'gec', readonly Tip[]> = {
  regl: [
    tip('simsek', 'Sıcak tut', 'Havluya sarılı bir sıcak su torbası krampı hafifletebilir.', 'agri'),
    tip('alev', 'Hafif hareket', 'Kısa bir yürüyüş ya da birkaç esneme ağrıya iyi gelebilir.', 'hareket'),
    tip('damla', 'Kanamayı yaz', 'İlk iki gün genelde en yoğunudur. Yazarsan bir sonrakine hazırlanırsın.', 'kanama'),
    tip('kalkan', 'Süresine bak', 'Tampon ve kapta yönergede yazan süreyi aşma.', 'urunler'),
  ],
  folik: [
    tip('gunes', 'Yeni bir başlangıç', 'Regl sonrası pek çok kişi kendini daha dinç hisseder. Sende nasıl?', 'evreler'),
    tip('alev', 'Tempo zamanı', 'Enerjin varsa ertelediğin sporu bu günlere koyabilirsin.', 'hareket'),
    tip('damla', 'Akıntı değişiyor', 'Yumurtlama yaklaştıkça akıntı daha ıslak olur. Yazınca düzenini görürsün.', 'akinti'),
  ],
  yum: [
    tip('filiz', 'Yumurtlama dolayı', 'Akıntı saydam ve kaygan olabilir. Kesin gün takvimden bilinemez.', 'dogurgan'),
    tip('isi', 'Isını izliyorsan', 'Her sabah aynı saatte, yataktan kalkmadan ölç.', 'dogurgan'),
    tip('uyari', 'Takvim korumaz', 'Hamilelik istemiyorsan takvime güvenme, bir yöntem seç.', 'dogurgan'),
  ],
  luteal: [
    tip('kase', 'Az az, sık sık', 'Regl öncesi günlerde iki üç saatte bir küçük öğünler iyi gelebilir.', 'pms'),
    tip('uyku', 'Uykuna yer aç', 'Bu günlerde uyku bozulabilir. Bu akşam biraz erken yatmayı dene.', 'hareket'),
    tip('yuz', 'Kendine nazik ol', 'Gerginlik ve hassaslık regl yaklaşırken artabilir, genelde regl başlayınca geçer.', 'pms'),
    tip('kutular', 'Çantanı hazırla', 'Regl yaklaşıyor. Yanına bir iki ped koy.', 'urunler'),
  ],
  gec: [
    tip('takvim', 'Regl gecikti mi?', 'Birkaç gün oynaması olağandır. Ne zaman test yapmalı, ne zaman danışmalı?', 'gecikme'),
    tip('analiz', 'Düzensiz mi?', 'Hangi aralık olağan, hangisi değil, kısaca.', 'duzensiz'),
  ],
  her: [
    tip('dongu', 'Döngü nasıl sayılır?', 'Reglin ilk günü 1 sayılır. 21 ile 35 gün arası olağandır.', 'dongu'),
    tip('yuz', 'İki döngü yaz', 'PMS belirtilerini iki döngü yazınca hangi günlere denk geldiği ortaya çıkar.', 'pms'),
    tip('uyari', 'Ne zaman danışmalı?', 'Hangi değişiklik beklemez, tek listede.', 'danis'),
    tip('damla', 'Kanama çok mu yoğun?', 'Yedi işaretten biri sana uyuyor mu, bak.', 'yogun'),
    tip('hilal', 'Dört evre', 'Hormonlar ay boyunca nasıl değişiyor?', 'evreler'),
    tip('bugun', 'Tahmin nasıl çıkıyor?', 'Nar yalnız senin geçmişine bakar.', 'tahmin'),
    tip('kilit', 'Kayıtların telefonda', 'Nar’ın internet izni yok, hiçbir yere gönderemez.', 'gizlilik'),
  ],
  geb: [
    tip('takvim', 'Kontrollerini planla', 'Hamilelik boyunca en az dört kontrol önerilir.', 'kontroller'),
    tip('uyari', 'Hemen aranacak durumlar', 'Hangi belirtide ertesi günü beklememeli?', 'acil'),
    tip('uyku', 'Dinlenmeye yer aç', 'Yorgunluk sık görülür. Gün içinde kısa molalar ver.', 'kontroller'),
  ],
};
/** O gün gösterilecek öneriler: önce evreye uyanlar, sonra genel olanlar. Aynı yazı iki kez çıkmaz. */
export function tipsFor(T: Day, where: keyof typeof TIPS | null, count = 4): Tip[] {
  const turn = (l: readonly Tip[]) => l.map((_, i) => l[(T + i) % l.length]!);
  const all = where === 'geb' ? turn(TIPS.geb) : [...(where && where !== 'her' ? turn(TIPS[where]).slice(0, 2) : []), ...turn(TIPS.her)];
  return all.filter((x, i) => all.findIndex((y) => y.article === x.article) === i).slice(0, count);
}
