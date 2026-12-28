package app.dongutakibi.bildirim

import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/** Bildirimden yazılan kaydın sonucunu aynı bildirimin yerinde gösterir. */
class BildirimModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("Bildirim")
    Function("sonuc") { etiket: String, baslik: String, yazi: String, oldu: Boolean ->
      val context = appContext.reactContext ?: throw Exceptions.ReactContextLost()
      Yuzler.sonuc(context, etiket, baslik, yazi, oldu)
    }
  }
}
