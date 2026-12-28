package app.dongutakibi.dosya

import android.app.Activity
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

/** Kaydetme ekranı, otomatik yedeğin klasörü, yedek şifresi ve ekran perdesi. Telefonun kendi "Kaydet" ekranını açar ve yazıyı kişinin seçtiği yere yazar. */
class DosyaModule : Module() {
  @Volatile private var perde = false

  override fun definition() = ModuleDefinition {
    Name("Dosya")

    lateinit var launcher: AppContextActivityResultLauncher<String, Uri?>
    lateinit var klasorSecici: AppContextActivityResultLauncher<String, Uri?>

    RegisterActivityContracts {
      launcher = registerForActivityResult(YeniDosya())
      klasorSecici = registerForActivityResult(KlasorSec())
    }

    /* Kaydedildiyse true, vazgeçildiyse false döner; yazılamazsa hata verir. */
    AsyncFunction("kaydet") Coroutine { ad: String, metin: String ->
      val uri: Uri? = launcher.launch(ad)
      if (uri == null) {
        false
      } else {
        withContext(Dispatchers.IO) {
          Klasor.bosalt(resolver, uri).use { it.write(metin.toByteArray(Charsets.UTF_8)) }
        }
        true
      }
    }

    /* Seçilen klasörün izni telefon yeniden açılınca da sürer. Vazgeçildiyse null döner. */
    AsyncFunction("klasorSec") Coroutine { ->
      klasorSecici.launch("")?.let {
        resolver.takePersistableUriPermission(it, OKU_YAZ)
        withContext(Dispatchers.IO) { Klasor.tanit(resolver, it) }
      }
    }
    AsyncFunction("klasoreYaz") Coroutine { klasor: String, ad: String, onek: String, sakla: Int, metin: String ->
      withContext(Dispatchers.IO) { Klasor.yaz(resolver, Uri.parse(klasor), ad, onek, sakla, metin) }
    }
    AsyncFunction("klasorBirak") { klasor: String ->
      runCatching { resolver.releasePersistableUriPermission(Uri.parse(klasor), OKU_YAZ) }
      Unit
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
    /* Otomatik yedek şifreyi değil, ondan bir kez üretilen anahtarı kullanır. */
    AsyncFunction("anahtarYap") Coroutine { sifre: String, tur: Int ->
      withContext(Dispatchers.Default) { Sifre.anahtarYap(sifre, tur) }
    }
    AsyncFunction("kilitle") Coroutine { metin: String, anahtar: String ->
      withContext(Dispatchers.Default) { Sifre.kilitle(metin, anahtar) }
    }
    /* Şifre yanlışsa ya da dosya bozulmuşsa null döner. */
    AsyncFunction("coz") Coroutine { veri: String, sifre: String, tuz: String, iv: String, tur: Int ->
      withContext(Dispatchers.Default) { Sifre.coz(veri, sifre, tuz, iv, tur) }
    }
  }

  private val resolver get() = appContext.reactContext?.contentResolver ?: throw Exceptions.ReactContextLost()

  /** Uygulama açılırken JS iş parçacığından da çağrılabilir; pencereye yalnız ekranın kendi iş parçacığı dokunabilir. */
  private fun perdeyiUygula() {
    val activity = appContext.currentActivity ?: return
    activity.runOnUiThread {
      if (perde) activity.window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
      else activity.window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }
  }
}

private const val OKU_YAZ = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION

private class KlasorSec : AppContextActivityResultContract<String, Uri?> {
  override fun createIntent(context: Context, input: String): Intent =
    Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).addFlags(OKU_YAZ or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)

  override fun parseResult(input: String, resultCode: Int, intent: Intent?): Uri? =
    if (resultCode == Activity.RESULT_OK) intent?.data else null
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
