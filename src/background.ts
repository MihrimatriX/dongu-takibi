import { planReminders } from './core/reminders';
import { REMINDER_LIMIT, syncReminders } from './platform/notify';
import { refreshWidget, startWidget } from './platform/widget';
import { onDataChange, realCalc } from './store';

let timer: ReturnType<typeof setTimeout> | undefined;
export const syncNow = () => {
  clearTimeout(timer);
  return syncReminders(planReminders(realCalc(), new Date(), REMINDER_LIMIT));
};

/** Kayıt değiştikçe widget'ı hemen, hatırlatmaları da art arda dokunuşlar bitince yeniler. */
export function startBackground() {
  startWidget(syncNow);
  onDataChange(() => {
    refreshWidget();
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 600);
  });
}
