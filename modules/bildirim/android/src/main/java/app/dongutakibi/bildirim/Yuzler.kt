package app.dongutakibi.bildirim

import android.app.Notification
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.RemoteViews
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.notifications.notifications.presentation.builders.ExpoNotificationBuilder
import java.util.concurrent.ConcurrentHashMap

/** Beş yüzlü bildirim ve dokunduktan sonra yerine geçen kısa yanıt. */
internal object Yuzler {
  const val ETIKET = "etiket"
  const val GUN = "gun"
  const val RUH = "m"

  /** `src/platform/notify.ts` ile aynı kanal; expo-notifications her bildirimi 0 numarasıyla gösterir. */
  private const val KANAL = "hatirlatma"
  private const val NUMARA = 0
  /** Cevaplanmayan soru ertesi akşama kalmasın, iki günün yüzleri karışmasın. */
  private const val OMUR = 20 * 60 * 60 * 1000L
  private const val YANIT_OMRU = 5000L

  private val yuzler = intArrayOf(R.id.yuz1, R.id.yuz2, R.id.yuz3, R.id.yuz4, R.id.yuz5)
  private val adlar = intArrayOf(R.id.ad1, R.id.ad2, R.id.ad3, R.id.ad4, R.id.ad5)

  /** Dokunulmuş ama uygulamadan yanıtı gelmemiş bildirimler. */
  private val bekleyen: MutableSet<String> = ConcurrentHashMap.newKeySet()

  fun ekle(context: Context, sade: Notification, etiket: String, gun: Int, gizli: Boolean): Notification {
    val baslik = sade.extras.getCharSequence(Notification.EXTRA_TITLE)
    val yazi = sade.extras.getCharSequence(Notification.EXTRA_TEXT)
    val kisa = RemoteViews(context.packageName, R.layout.nar_yuzler_kisa)
    val genis = RemoteViews(context.packageName, R.layout.nar_yuzler_genis)
    genis.setTextViewText(R.id.yazi, yazi)
    if (yazi.isNullOrEmpty()) genis.setViewVisibility(R.id.yazi, View.GONE)
    if (gizli) adlar.forEach { genis.setViewVisibility(it, View.GONE) }
    yuzler.forEachIndexed { i, id ->
      val niyet = dokunus(context, etiket, gun, i + 1)
      kisa.setOnClickPendingIntent(id, niyet)
      genis.setOnClickPendingIntent(id, niyet)
    }
    return Notification.Builder.recoverBuilder(context, sade).apply {
      setStyle(Notification.DecoratedCustomViewStyle())
      setCustomContentView(kisa)
      setCustomBigContentView(genis)
      /* Kapalıyken yalnız yüzler sığar; soru üstteki küçük satırda durur (yeni sürümlerde bildirim açılınca görünür). */
      setSubText(baslik)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) setTimeoutAfter(OMUR)
    }.build()
  }

  private fun dokunus(context: Context, etiket: String, gun: Int, m: Int): PendingIntent {
    val niyet = Intent(context, YuzAlici::class.java)
      /* Adres farklı olmazsa Android beş düğmeyi tek düğme sayar. */
      .setData(Uri.Builder().scheme("nar").authority("yuz").appendPath(etiket).appendPath(m.toString()).build())
      .putExtra(ETIKET, etiket).putExtra(GUN, gun).putExtra(RUH, m)
    return PendingIntent.getBroadcast(context, 0, niyet, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
  }

  fun bekle(context: Context, etiket: String) {
    bekleyen.add(etiket)
    goster(context, etiket, "Kaydediliyor", "", false)
  }

  fun sonuc(context: Context, etiket: String, baslik: String, yazi: String, oldu: Boolean) {
    bekleyen.remove(etiket)
    goster(context, etiket, baslik, yazi, oldu)
  }

  /** İş bitti ama yanıt gelmediyse kayıt yapılmamıştır; "Kaydediliyor" yazısı öylece kalmasın. */
  fun bitti(context: Context, etiket: String) {
    if (bekleyen.contains(etiket)) sonuc(context, etiket, "Kaydedilemedi", "Dokunup uygulamada yaz.", false)
  }

  private fun goster(context: Context, etiket: String, baslik: String, yazi: String, kapanir: Boolean) {
    val yonetici = NotificationManagerCompat.from(context)
    val bilgi = context.packageManager.getApplicationInfo(context.packageName, PackageManager.GET_META_DATA).metaData
    val bildirim = NotificationCompat.Builder(context, KANAL).apply {
      setSmallIcon(bilgi?.getInt(ExpoNotificationBuilder.META_DATA_DEFAULT_ICON_KEY)?.takeIf { it != 0 } ?: context.applicationInfo.icon)
      bilgi?.getInt(ExpoNotificationBuilder.META_DATA_DEFAULT_COLOR_KEY)?.takeIf { it != 0 }?.let { color = context.getColor(it) }
      setContentTitle(baslik)
      if (yazi.isNotEmpty()) setContentText(yazi)
      setOnlyAlertOnce(true)
      setAutoCancel(true)
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        setContentIntent(PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE))
      }
      if (kapanir) setTimeoutAfter(YANIT_OMRU)
    }.build()
    try {
      yonetici.notify(etiket, NUMARA, bildirim)
    } catch (_: SecurityException) {
      /* Bildirim izni bu arada kapatılmış; kayıt yine yapılır. */
    }
    /* Kendiliğinden kapanma Android 8'de geldi. */
    if (kapanir && Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      Handler(Looper.getMainLooper()).postDelayed({ yonetici.cancel(etiket, NUMARA) }, YANIT_OMRU)
    }
  }
}
