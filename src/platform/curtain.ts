import { requireOptionalNativeModule } from 'expo';

/**
 * Son uygulamalar ekranında ve ekran görüntüsünde içeriği gizler. Kaynağı: modules/dosya.
 * expo-screen-capture Android'de ekran görüntüsünü de dinlediği için burada kullanılmaz.
 */
const native = requireOptionalNativeModule<{ perde(on: boolean): Promise<void> }>('Dosya');
export const setCurtain = async (on: boolean) => {
  /* Telefon desteklemiyorsa kilit yine çalışır. */
  await native?.perde(on).catch(() => undefined);
};
