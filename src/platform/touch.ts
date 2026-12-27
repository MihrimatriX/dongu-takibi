import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const quiet = (p: Promise<unknown>) => void p.catch(() => undefined);
/** Kayıt anında hafif bir titreşim. Telefonda dokunma titreşimi kapalıysa çalışmaz. */
export const tap = () =>
  quiet(Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Context_Click) : Haptics.selectionAsync());
export const done = () =>
  quiet(Platform.OS === 'android' ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
