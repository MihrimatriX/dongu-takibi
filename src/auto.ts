import { autoName, isDue, KEEP, prefixOf, type Auto, type Every } from './core/auto';
import { encodeBackup } from './core/codec';
import { today } from './core/date';
import { ROUNDS, wrap } from './core/secret';
import { lockWith, makeKey } from './platform/cipher';
import { dropFolder, writeFolder, type Folder } from './platform/file';
import { getState, realCalc, setAuto } from './store';

/** Yedeği klasöre yazar; olduysa kaç gününün yedeği olduğunu, olmadıysa null döner. */
async function write(a: Auto): Promise<number | null> {
  const T = today();
  try {
    const sealed = await lockWith(encodeBackup(realCalc().data, T), a.anahtar);
    await writeFolder(a.uri, autoName(a, T), prefixOf(a), KEEP, wrap({ tuz: a.tuz, tur: a.tur, ...sealed }));
    return T;
  } catch (e) {
    console.warn('Otomatik yedek alınamadı', e);
    return null;
  }
}

let running: Promise<boolean> | null = null;
/** Otomatik yedeği şimdi alır. Aynı anda tek yedek yazılır. */
export function backupNow(): Promise<boolean> {
  running ??= (async () => {
    const a = getState().auto;
    if (!a) return false;
    const son = await write(a);
    const now = getState().auto;
    /* Yazılırken kapatılmış ya da başka klasör seçilmiş olabilir. */
    if (now?.uri === a.uri && now.tuz === a.tuz && (son !== null || !now.hata)) setAuto(son === null ? { ...now, hata: true } : { ...now, son, hata: false });
    return son !== null;
  })().finally(() => { running = null; });
  return running;
}
/** Uygulamadan çıkarken, widget yenilenirken ve bildirimden kayıt yapılınca çağrılır. */
export async function backupIfDue(late = 0): Promise<void> {
  const a = getState().auto;
  if (a && realCalc().data.plan.basladi && isDue(a, today(), late)) await backupNow();
}

/** Şifreden anahtarı üretir ve ilk yedeği hemen yazar. İlki yazılamazsa hiçbir şey açılmaz. */
export async function startAuto(secret: string, gun: Every, folder: Folder): Promise<boolean> {
  const first: Auto = { ...folder, ...(await makeKey(secret)), tur: ROUNDS, gun, son: null, hata: false };
  const son = await write(first);
  if (son !== null && setAuto({ ...first, son })) return true;
  dropFolder(folder.uri);
  return false;
}
/** Başka klasöre geçer; yazılamazsa eskisi kalır. */
export async function moveAuto(folder: Folder): Promise<boolean> {
  const old = getState().auto;
  if (!old) return false;
  const next = { ...old, ...folder };
  const son = await write(next);
  const ok = son !== null && setAuto({ ...next, son, hata: false });
  if (folder.uri !== old.uri) dropFolder(ok ? old.uri : folder.uri);
  return ok;
}
/** Klasördeki yedekler durur. */
export function stopAuto(): void {
  const old = getState().auto;
  if (old && setAuto(null)) dropFolder(old.uri);
}
