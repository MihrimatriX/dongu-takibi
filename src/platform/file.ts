import { requireNativeModule } from 'expo';
import { File } from 'expo-file-system';
import { Platform, Share } from 'react-native';

/** Bundan büyük bir dosya bu uygulamanın yedeği olamaz. */
const MAX = 30_000_000;

/** Kişinin seçtiği yere yazar. Vazgeçerse false döner. */
export async function saveFile(name: string, text: string): Promise<boolean> {
  if (Platform.OS !== 'android') return (await Share.share({ message: text, title: name })).action === Share.sharedAction;
  /* Kaynağı: modules/dosya */
  return requireNativeModule<{ kaydet(ad: string, metin: string): Promise<boolean> }>('Dosya').kaydet(name, text);
}

/** Seçilen dosyanın yazısı; vazgeçilirse null, dosya yedek olamayacak kadar büyükse boş. */
export async function openFile(): Promise<string | null> {
  /* Bazı dosya uygulamaları JSON'u başka bir tür sayar, o yüzden tür süzülmez. */
  const answer = await File.pickFileAsync();
  if (answer.canceled) return null;
  return answer.result.size > MAX ? '' : answer.result.text();
}
