/** Yalnız geliştirme sırasında tarayıcıda denemek için. */
export const newSalt = () => crypto.randomUUID();
export const digest = async (text: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
export const canUseBody = async () => false;
export const askBody = async () => false;
export const setCurtain = async (_on: boolean) => undefined;
