import type { Reminder } from '../core/reminders';

/* Tarayıcıda deneme için: bildirim yok, kurulacak liste konsoldan okunabilir. */
export const REMINDER_LIMIT = 200;
export const remindersAllowed = async () => true;
export const allowReminders = async (): Promise<'ok' | 'no' | 'blocked'> => 'ok';
export const onTime = async () => true;
export const askOnTime = async () => true;
export const syncReminders = async (list: Reminder[], _hidden: boolean) => {
  (globalThis as { hatirlatmalar?: Reminder[] }).hatirlatmalar = list;
};
export const clearShown = () => undefined;
export const showSample = async (_title: string, _body: string) => undefined;
