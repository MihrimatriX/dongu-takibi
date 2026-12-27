package app.dongutakibi.dosya

import android.app.Activity
import android.content.ContentResolver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.view.WindowManager
import expo.modules.kotlin.activityresult.AppContextActivityResultContract
import expo.modules.kotlin.activityresult.AppContextActivityResultLauncher
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.functions.Coroutine
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.IOException
import java.io.OutputStream

/** Kaydetme ekranı, yedek şifresi ve ekran perdesi. Telefonun kendi "Kaydet" ekranını açar ve yazıyı kişinin seçtiği yere yazar. */
class DosyaModule : Module() {
  @Volatile private var perde = false

  override fun definition() = ModuleDefinition {
    Name("Dosya")

    lateinit var launcher: AppContextActivityResultLauncher<String, Uri?>

    RegisterActivityContracts {
      launcher = registerForActivityResult(YeniDosya())
    }

    /* Kaydedildiyse true, vazgeçildiyse false döner; yazılamazsa hata verir. */
    AsyncFunction("kaydet") Coroutine { ad: String, metin: String ->
      val uri: Uri? = launcher.launch(ad)
      if (uri == null) {
        false
      } else {
        val resolver = appContext.reactContext?.contentResolver ?: throw Exceptions.ReactContextLost()
        withContext(Dispatchers.IO) {
          bosalt(resolver, uri).use { it.write(metin.toByteArray(Charsets.UTF_8)) }
        }
        true
      }
    }

    /* Son uygulamalar ekranında ve ekran görüntüsünde içerik görünmez. Ekran henüz yoksa açılınca uygulanır. */
    AsyncFunction("perde") { acik: Boolean ->
      perde = acik
      perdeyiUygula()
    }.runOnQueue(Queues.MAIN)
    OnActivityEntersForeground { perdeyiUygula() }

    AsyncFunction("sifrele") Coroutine { metin: String, sifre: String, tur: Int ->
      withContext(Dispatchers.Default) { Sifre.sifrele(metin, sifre, tur) }
    }
    /* Şifre yanlışsa ya da dosya bozulmuşsa null döner. */
    AsyncFunction("coz") Coroutine { veri: String, sifre: String, tuz: String, iv: String, tur: Int ->
      withContext(Dispatchers.Default) { Sifre.coz(veri, sifre, tuz, iv, tur) }
    }
  }

  /** Uygulama açılırken JS iş parçacığından da çağrılabilir; pencereye yalnız ekranın kendi iş parçacığı dokunabilir. */
  private fun perdeyiUygula() {
    val activity = appContext.currentActivity ?: return
    activity.runOnUiThread {
      if (perde) activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
      else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
  }

  /** Var olan bir dosyanın üstüne kaydedilirse eski yazının sonu kalmasın diye önce boşaltarak açar. */
  private fun bosalt(resolver: ContentResolver, uri: Uri): OutputStream {
    val stream = try {
      resolver.openOutputStream(uri, "wt")
    } catch (_: Exception) {
      resolver.openOutputStream(uri, "w")
    }
    return stream ?: throw IOException("Dosya yazmak için açılamadı")
  }
}

private class YeniDosya : AppContextActivityResultContract<String, Uri?> {
  override fun createIntent(context: Context, input: String): Intent =
    Intent(Intent.ACTION_CREATE_DOCUMENT)
      .addCategory(Intent.CATEGORY_OPENABLE)
      .setType("application/json")
      .putExtra(Intent.EXTRA_TITLE, input)

  override fun parseResult(input: String, resultCode: Int, intent: Intent?): Uri? =
    if (resultCode == Activity.RESULT_OK) intent?.data else null
}
