import { requireOptionalNativeModule } from 'expo';
import { File } from 'expo-file-system';
import { Platform, Share } from 'react-native';

/** Bundan büyük bir dosya bu uygulamanın yedeği olamaz. */
const MAX = 30_000_000;

/* Kaynağı: modules/dosya */
const native = requireOptionalNativeModule<{
  kaydet(ad: string, metin: string): Promise<boolean>;
  klasorSec(): Promise<Folder | null>;
  klasoreYaz(klasor: string, ad: string, onek: string, sakla: number, metin: string): Promise<void>;
  klasorBirak(klasor: string): Promise<void>;
}>('Dosya');
const must = () => {
  if (!native) throw new Error('dosya modülü yok');
  return native;
};

/** Kişinin seçtiği yere yazar. Vazgeçerse false döner. */
export async function saveFile(name: string, text: string): Promise<boolean> {
  if (Platform.OS !== 'android') return (await Share.share({ message: text, title: name })).action === Share.sharedAction;
  return must().kaydet(name, text);
}

/** Seçilen dosyanın yazısı; vazgeçilirse null, dosya yedek olamayacak kadar büyükse boş. */
export async function openFile(): Promise<string | null> {
  /* Bazı dosya uygulamaları JSON'u başka bir tür sayar, o yüzden tür süzülmez. */
  const answer = await File.pickFileAsync();
  if (answer.canceled) return null;
  return answer.result.size > MAX ? '' : answer.result.text();
}

export type Folder = { uri: string; ad: string; telefonda: boolean };
/** Telefonun klasör seçicisini açar; vazgeçilirse null. */
export const pickFolder = async (): Promise<Folder | null> => must().klasorSec();
/** Klasöre yazar, `prefix` ile başlayan eskilerden son `keep` tanesini bırakır. Yazılamazsa hata verir. */
export const writeFolder = async (uri: string, name: string, prefix: string, keep: number, text: string) => must().klasoreYaz(uri, name, prefix, keep, text);
/** Artık kullanılmayan klasörün iznini geri verir. */
export const dropFolder = (uri: string) => void native?.klasorBirak(uri).catch(() => undefined);
