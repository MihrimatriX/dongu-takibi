import { backupIfDue } from './auto';
import * as A from './core/actions';
import { fmtDay } from './core/date';
import { MOOD } from './core/lists';
import { planReminders } from './core/reminders';
import { lower } from './core/text';
import { REMINDER_LIMIT, syncReminders } from './platform/notify';
import { startQuick, type Answer } from './platform/quick';
import { refreshWidget, startWidget } from './platform/widget';
import { editReal, getState, onDataChange, realCalc, tick } from './store';

let timer: ReturnType<typeof setTimeout> | undefined;
export const syncNow = () => {
  clearTimeout(timer);
  const calc = realCalc();
  return syncReminders(planReminders(calc, new Date(), REMINDER_LIMIT), calc.data.plan.ayar.gizli);
};
/** Ekran kapalıyken çalışan işlerin sonu: hatırlatmalar yenilenir, sırası geldiyse yedek alınır. */
const finish = async () => {
  await syncNow();
  await backupIfDue();
};

/** Bildirimdeki yüz, soruyu soran güne yazılır; gece yarısından sonra dokunulursa bile. */
export function recordMood(n: number, m: number): Answer {
  tick();
  const { plan } = realCalc().data;
  const mood = MOOD.find((x) => x[0] === m);
  const failed: Answer = { title: 'Kaydedilemedi', body: 'Dokunup uygulamada yaz.', ok: false };
  if (!mood || !plan.basladi || n > getState().today) return failed;
  editReal((d) => A.setDay(d, n, { m: mood[0] }));
  if (realCalc().data.log[n]?.m !== m) return failed;
  return { title: 'Kaydedildi', body: plan.ayar.gizli ? '' : `${n === getState().today ? 'Bugün' : fmtDay(n)}: ${lower(mood[1])}`, ok: true };
}

/** Kayıt değiştikçe widget'ı hemen, hatırlatmaları da art arda dokunuşlar bitince yeniler. */
export function startBackground() {
  startWidget(finish);
  startQuick(recordMood, finish);
  onDataChange(() => {
    refreshWidget();
    clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 600);
  });
}
