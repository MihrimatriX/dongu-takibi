import * as Screen from 'expo-screen-capture';

const KEY = 'perde';
export const setCurtain = async (on: boolean) => {
  try {
    if (on) await Screen.preventScreenCaptureAsync(KEY);
    else await Screen.allowScreenCaptureAsync(KEY);
    await (on ? Screen.enableAppSwitcherProtectionAsync() : Screen.disableAppSwitcherProtectionAsync());
  } catch {
    /* Telefon desteklemiyorsa kilit yine çalışır. */
  }
};
