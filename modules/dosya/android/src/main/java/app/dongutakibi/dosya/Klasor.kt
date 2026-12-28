package app.dongutakibi.dosya

import android.content.ContentResolver
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.DocumentsContract.Document
import java.io.IOException
import java.io.OutputStream

/** Otomatik yedeğin klasörü. Uygulama yalnız kişinin seçtiği klasörü görür, telefonun kalanına erişemez. */
internal object Klasor {
  private const val DEPO = "com.android.externalstorage.documents"
  private const val INDIRILENLER = "com.android.providers.downloads.documents"

  /** `telefonda`: SD kart ya da başka bir uygulamanın klasörü değil, telefonun kendi belleği. */
  fun tanit(resolver: ContentResolver, klasor: Uri): Map<String, Any> {
    val id = DocumentsContract.getTreeDocumentId(klasor)
    val depo = klasor.authority == DEPO
    val yol = if (depo) id.substringAfter(':', "") else ""
    return mapOf(
      "uri" to klasor.toString(),
      "ad" to yol.ifEmpty { adi(resolver, kok(klasor)) ?: "Seçtiğin klasör" },
      "telefonda" to (klasor.authority == INDIRILENLER || depo && (id.startsWith("primary:") || id.startsWith("home:"))),
    )
  }

  /**
   * Dosyayı yazar, geri okuyup karşılaştırır. Ancak ondan sonra `onek` ile başlayan kendi eski yedeklerinden
   * son `sakla` tanesi dışındakileri siler; klasördeki başka hiçbir dosyaya dokunmaz.
   */
  fun yaz(resolver: ContentResolver, klasor: Uri, ad: String, onek: String, sakla: Int, metin: String) {
    val eski = dosyalar(resolver, klasor).firstOrNull { it.first == ad }?.second
    val yer = eski ?: DocumentsContract.createDocument(resolver, kok(klasor), "application/json", ad) ?: throw IOException("Dosya oluşturulamadı")
    val veri = metin.toByteArray(Charsets.UTF_8)
    try {
      bosalt(resolver, yer).use { it.write(veri) }
      val okunan = resolver.openInputStream(yer)?.use { it.readBytes() }
      if (!veri.contentEquals(okunan)) throw IOException("Yazılan dosya geri okunamadı")
    } catch (e: Exception) {
      /* Yarım kalan dosya yedek sanılmasın. */
      if (eski == null) runCatching { DocumentsContract.deleteDocument(resolver, yer) }
      throw e
    }
    val benim = Regex(Regex.escape(onek) + "\\d{4}-\\d\\d-\\d\\d\\.json")
    dosyalar(resolver, klasor).filter { it.first != ad && benim.matches(it.first) }.sortedByDescending { it.first }.drop(sakla - 1)
      .forEach { (_, uri) -> runCatching { DocumentsContract.deleteDocument(resolver, uri) } }
  }

  /** Var olan bir dosyanın üstüne yazılırken eski yazının sonu kalmasın diye önce boşaltarak açar. */
  fun bosalt(resolver: ContentResolver, uri: Uri): OutputStream {
    val stream = try {
      resolver.openOutputStream(uri, "wt")
    } catch (_: Exception) {
      resolver.openOutputStream(uri, "w")
    }
    return stream ?: throw IOException("Dosya yazmak için açılamadı")
  }

  private fun kok(klasor: Uri): Uri = DocumentsContract.buildDocumentUriUsingTree(klasor, DocumentsContract.getTreeDocumentId(klasor))

  private fun adi(resolver: ContentResolver, uri: Uri): String? = runCatching {
    resolver.query(uri, arrayOf(Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
  }.getOrNull()

  private fun dosyalar(resolver: ContentResolver, klasor: Uri): List<Pair<String, Uri>> {
    val icindekiler = DocumentsContract.buildChildDocumentsUriUsingTree(klasor, DocumentsContract.getTreeDocumentId(klasor))
    val liste = mutableListOf<Pair<String, Uri>>()
    resolver.query(icindekiler, arrayOf(Document.COLUMN_DISPLAY_NAME, Document.COLUMN_DOCUMENT_ID), null, null, null)?.use {
      while (it.moveToNext()) liste += (it.getString(0) ?: continue) to DocumentsContract.buildDocumentUriUsingTree(klasor, it.getString(1))
    }
    return liste
  }
}
