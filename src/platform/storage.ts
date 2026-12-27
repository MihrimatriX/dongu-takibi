import { openDatabaseSync } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';

/* kv-store'un kendi dosyası. Aynı bağlantı paylaşılır, bu yüzden aşağıdaki işlem onun yazdıklarını da kapsar. */
const DATABASE = 'ExpoSQLiteStorage';
let db: ReturnType<typeof openDatabaseSync> | undefined;

/** Cihazdaki kalıcı kayıt (SQLite). Widget da aynı yerden okur. */
export const storage = {
  get: (key: string): string | null => Storage.getItemSync(key),
  set: (key: string, value: string): void => Storage.setItemSync(key, value),
  remove: (key: string): void => {
    Storage.removeItemSync(key);
  },
  keys: (): string[] => Storage.getAllKeysSync(),
  atomic: (f: () => void): void => {
    /* Tablo, ilk okumada kurulur; işlem başlamadan hazır olmalı. */
    if (!db) {
      Storage.getItemSync('plan');
      db = openDatabaseSync(DATABASE);
    }
    db.withTransactionSync(f);
  },
};
