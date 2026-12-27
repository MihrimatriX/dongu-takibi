import Storage from 'expo-sqlite/kv-store';

/** Cihazdaki kalıcı kayıt (SQLite). Widget da aynı yerden okur. */
export const storage = {
  get: (key: string): string | null => Storage.getItemSync(key),
  set: (key: string, value: string): void => Storage.setItemSync(key, value),
  remove: (key: string): void => {
    Storage.removeItemSync(key);
  },
  keys: (): string[] => Storage.getAllKeysSync(),
};
