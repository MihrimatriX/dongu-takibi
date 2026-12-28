import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Reminder } from '../core/reminders';

const CHANNEL = 'hatirlatma';
const PREFIX = 'hatirlat-';
/** iOS en çok 64 bekleyen bildirim tutar. */
export const REMINDER_LIMIT = Platform.OS === 'ios' ? 60 : 200;

/* Uygulama açıkken de bildirim görünsün. */
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const channel = () =>
  Platform.OS === 'android'
    ? Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Hatırlatmalar', importance: Notifications.AndroidImportance.DEFAULT, lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE })
    : Promise.resolve(null);

export const remindersAllowed = () => Notifications.getPermissionsAsync().then((p) => p.granted, () => false);

/** İzin yoksa ister. "blocked": telefon artık sormuyor, ayarlardan açılmalı. */
export async function allowReminders(): Promise<'ok' | 'no' | 'blocked'> {
  try {
    /* Android 13 ve sonrası izni ancak bir kanal varken sorar. */
    await channel();
    const now = await Notifications.getPermissionsAsync();
    if (now.granted) return 'ok';
    if (!now.canAskAgain) return 'blocked';
    const next = await Notifications.requestPermissionsAsync();
    return next.granted ? 'ok' : next.canAskAgain ? 'no' : 'blocked';
  } catch {
    return 'blocked';
  }
}

/** Android 12 ve sonrasında tam saatinde bildirim ayrı bir izindir; yoksa telefon hatırlatmayı biraz geciktirebilir. */
export const onTime = () =>
  Platform.OS === 'android' ? Notifications.getExactAlarmPermissionsAsync().then((p) => p.granted, () => true) : Promise.resolve(true);
/** Telefonun izin ekranını açar, kişi dönünce biter. */
export const askOnTime = () => Notifications.requestExactAlarmPermissionsAsync().then((p) => p.granted, () => false);

const keyOf = (r: Reminder) => `${PREFIX}${r.at.getTime()}-${r.title}-${r.body}${r.ask === undefined ? '' : '-yuz'}`;

/**
 * Telefon uygulamayı zorla durdurunca (ayarlardan ya da pil koruması) kurulu alarmları siler, ama
 * kayıtlı listede hâlâ dururlar. Bu yüzden uygulama her baştan başladığında hepsi bir kez yeniden kurulur.
 */
let started = false;
/** Hatırlatmalar tam saatli kuruldu mu? İzin sonradan verilince hepsi bir kez daha kurulur. */
let exact = false;

async function sync(list: Reminder[], hidden: boolean) {
  const old = await Notifications.getAllScheduledNotificationsAsync();
  const mine = new Set(old.map((x) => x.identifier).filter((x) => x.startsWith(PREFIX)));
  const want = new Map(list.map((r) => [keyOf(r), r]));
  /* Yalnız farkı uygular: değişmeyen hatırlatmaya dokunulmaz, yarıda kesilirse de çoğu yerinde kalır. */
  for (const id of mine) if (!want.has(id)) await Notifications.cancelScheduledNotificationAsync(id);
  if (!want.size || !(await remindersAllowed())) return;
  await channel();
  const now = await onTime();
  if (now && !exact) started = false;
  for (const [identifier, r] of want) {
    if (started && mine.has(identifier)) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      /* Yüzleri modules/bildirim çizer; konu gizliyse altlarına adları yazılmaz. */
      content: { title: r.title, body: r.body, ...(r.ask === undefined ? {} : { data: { yuz: r.ask, gizli: hidden } }) },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
    });
  }
  started = true;
  exact = now;
}

let queue: Promise<void> = Promise.resolve();
/** Bekleyen hatırlatmaları listeyle aynı hale getirir. Çağrılar sıraya girer. */
export const syncReminders = (list: Reminder[], hidden: boolean) =>
  (queue = queue.then(() => sync(list, hidden)).catch((e: unknown) => console.warn('Hatırlatmalar kurulamadı', e)));

/** Bildirimin nasıl görüneceğini hemen gösterir. */
export async function showSample(title: string, body: string) {
  await channel();
  await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: Platform.OS === 'android' ? { channelId: CHANNEL } : null });
}
/** Uygulama açılınca eski bildirimler kalksın. */
export const clearShown = () => void Notifications.dismissAllNotificationsAsync().catch(() => undefined);
