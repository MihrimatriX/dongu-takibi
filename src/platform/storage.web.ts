/** Yalnız geliştirme sırasında tarayıcıda denemek için. */
export const storage = {
  get: (key: string): string | null => localStorage.getItem(key),
  set: (key: string, value: string): void => localStorage.setItem(key, value),
  remove: (key: string): void => localStorage.removeItem(key),
  keys: (): string[] => Object.keys(localStorage),
  atomic: (f: () => void): void => f(),
};
