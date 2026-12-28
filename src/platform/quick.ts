import { requireOptionalNativeModule } from 'expo';
import { AppRegistry } from 'react-native';

/* Kaynağı: modules/bildirim. Bildirimdeki yüze dokununca uygulama ekranı açılmadan bu görev çalışır. */
const native = requireOptionalNativeModule<{ sonuc(etiket: string, baslik: string, yazi: string, oldu: boolean): void }>('Bildirim');
type Tap = { etiket: string; gun: number; m: number };
export type Answer = { title: string; body: string; ok: boolean };

export function startQuick(record: (n: number, m: number) => Answer, after: () => Promise<unknown>) {
  if (!native) return;
  AppRegistry.registerHeadlessTask('NarYuz', () => async ({ etiket, gun, m }: Tap) => {
    const a = record(gun, m);
    native.sonuc(etiket, a.title, a.body, a.ok);
    /* Bitmesi beklenir; görev bitince telefon uygulamayı kapatabilir. */
    await after();
  });
}
