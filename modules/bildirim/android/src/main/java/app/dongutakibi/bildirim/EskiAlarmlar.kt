package app.dongutakibi.bildirim

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.SharedPreferencesNotificationsStore

/**
 * 1.1.0 ve öncesinin kurduğu alarmlar doğrudan expo'nun alıcısına bağlı. Güncellemede expo hepsini bir de
 * BildirimServisi'ne kurar, eskiler de kalır ve hatırlatma iki kez gösterilir. Eskiler burada silinir.
 */
class EskiAlarmlar : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_MY_PACKAGE_REPLACED) return
    val alarmlar = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val eski = NotificationsService::class.java.name
    val izin = PendingIntent.FLAG_NO_CREATE or if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
    for (istek in SharedPreferencesNotificationsStore(context).allNotificationRequests) {
      /* NotificationsService.createNotificationTrigger ile aynı kimlik; yalnız alıcı eskisi. */
      val adres = Uri.parse("expo-notifications://notifications/").buildUpon()
        .appendPath("scheduled").appendPath(istek.identifier).appendPath("trigger").build()
      val tetik = Intent(NotificationsService.NOTIFICATION_EVENT_ACTION, adres).setComponent(ComponentName(context.packageName, eski))
      PendingIntent.getBroadcast(context, eski.hashCode(), tetik, izin)?.let { alarmlar.cancel(it); it.cancel() }
    }
  }
}
