package app.dongutakibi.bildirim

import android.content.Context
import expo.modules.notifications.notifications.model.Notification
import expo.modules.notifications.notifications.model.NotificationBehaviorRecord
import expo.modules.notifications.service.NotificationsService
import expo.modules.notifications.service.delegates.ExpoPresentationDelegate
import expo.modules.notifications.service.interfaces.PresentationDelegate

/** Hatırlatmaları expo-notifications kurar ve gösterir; burada yalnız ruh halini soranlara beş yüz eklenir. */
class BildirimServisi : NotificationsService() {
  override fun getPresentationDelegate(context: Context): PresentationDelegate = YuzluSunum(context)
}

private class YuzluSunum(context: Context) : ExpoPresentationDelegate(context) {
  override suspend fun createNotification(notification: Notification, notificationBehavior: NotificationBehaviorRecord?): android.app.Notification {
    val sade = super.createNotification(notification, notificationBehavior)
    val istek = notification.notificationRequest
    val veri = istek.content.body ?: return sade
    val gun = veri.optInt("yuz", -1)
    return if (gun < 0) sade else Yuzler.ekle(context, sade, istek.identifier, gun, veri.optBoolean("gizli"))
  }
}
