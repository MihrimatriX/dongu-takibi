import * as Crypto from 'expo-crypto';
import * as Auth from 'expo-local-authentication';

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

export { setCurtain } from './curtain';
