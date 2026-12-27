import * as Crypto from 'expo-crypto';
import * as Auth from 'expo-local-authentication';
import * as Screen from 'expo-screen-capture';
import { Platform } from 'react-native';

export const newSalt = () => Crypto.randomUUID();
export const digest = (text: string) => Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);

/** Telefonda kayıtlı parmak izi ya da yüz var mı. */
export const canUseBody = async () => {
  try {
    return (await Auth.hasHardwareAsync()) && (await Auth.isEnrolledAsync());
  } catch {
    return false;
  }
};
/** Telefonun kendi parmak izi ya da yüz ekranı. Telefon şifresine düşmez, uygulamanın şifresi sorulur. */
export const askBody = async (): Promise<boolean> => {
  try {
    const answer = await Auth.authenticateAsync({
      promptMessage: 'Döngü takibi', cancelLabel: 'Şifreyi yaz', fallbackLabel: '', disableDeviceFallback: true, requireConfirmation: false,
    });
    return answer.success;
  } catch {
    return false;
  }
};

const KEY = 'perde';
/** Son uygulamalar ekranında ve ekran görüntüsünde içeriği gizler. */
export const setCurtain = async (on: boolean) => {
  try {
    if (on) await Screen.preventScreenCaptureAsync(KEY);
    else await Screen.allowScreenCaptureAsync(KEY);
    if (Platform.OS === 'ios') await (on ? Screen.enableAppSwitcherProtectionAsync() : Screen.disableAppSwitcherProtectionAsync());
  } catch {
    /* Telefon desteklemiyorsa kilit yine çalışır. */
  }
};
