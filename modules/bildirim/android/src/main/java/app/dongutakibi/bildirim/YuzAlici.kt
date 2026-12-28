package app.dongutakibi.bildirim

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.work.Data
import androidx.work.OneTimeWorkRequest
import androidx.work.OutOfQuotaPolicy
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.reactnativeandroidwidget.oss.HeadlessJsTaskWorker

/** Bildirimdeki bir yüze dokunulunca kaydı uygulamanın kendi koduna yaptırır; ekran açılmaz. */
class YuzAlici : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val etiket = intent.getStringExtra(Yuzler.ETIKET) ?: return
    Yuzler.bekle(context, etiket)
    val veri = Data.Builder()
      .putString(Yuzler.ETIKET, etiket)
      .putInt(Yuzler.GUN, intent.getIntExtra(Yuzler.GUN, -1))
      .putInt(Yuzler.RUH, intent.getIntExtra(Yuzler.RUH, 0))
      .build()
    val talep = OneTimeWorkRequest.Builder(YuzIsi::class.java).setInputData(veri)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) talep.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
    WorkManager.getInstance(context).enqueue(talep.build())
  }
}

/** `src/platform/quick.ts` içindeki göreve haber verir. Widget'ların işiyle aynı yoldan çalışır. */
class YuzIsi(context: Context, params: WorkerParameters) : HeadlessJsTaskWorker(context, params) {
  override fun getTaskConfig(data: Data) = HeadlessJsTaskConfig("NarYuz", Arguments.makeNativeMap(data.keyValueMap), SURE, true)

  override fun onHeadlessJsTaskFinish(taskId: Int) {
    super.onHeadlessJsTaskFinish(taskId)
    inputData.getString(Yuzler.ETIKET)?.let { Yuzler.bitti(applicationContext, it) }
  }

  private companion object {
    const val SURE = 30_000L
  }
}
