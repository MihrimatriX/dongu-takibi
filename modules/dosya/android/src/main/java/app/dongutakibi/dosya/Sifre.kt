package app.dongutakibi.dosya

import android.util.Base64
import java.nio.ByteBuffer
import java.security.GeneralSecurityException
import java.security.SecureRandom
import javax.crypto.Cipher
import javax.crypto.Mac
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec
import kotlin.experimental.xor

/** Şifreli yedek: PBKDF2 (HMAC-SHA256) ile anahtar, AES-256-GCM ile içerik. */
internal object Sifre {
  private const val ETIKET = 128

  fun sifrele(metin: String, sifre: String, tur: Int): Map<String, String> {
    val tuz = rastgele(16)
    return mapOf("tuz" to yaz(tuz)) + kilitle(metin, anahtar(sifre.toByteArray(Charsets.UTF_8), tuz, tur))
  }

  fun anahtarYap(sifre: String, tur: Int): Map<String, String> {
    val tuz = rastgele(16)
    return mapOf("tuz" to yaz(tuz), "anahtar" to yaz(anahtar(sifre.toByteArray(Charsets.UTF_8), tuz, tur)))
  }

  fun kilitle(metin: String, anahtar: String): Map<String, String> = kilitle(metin, oku(anahtar))

  private fun kilitle(metin: String, anahtar: ByteArray): Map<String, String> {
    val iv = rastgele(12)
    val veri = makine(Cipher.ENCRYPT_MODE, anahtar, iv).doFinal(metin.toByteArray(Charsets.UTF_8))
    return mapOf("iv" to yaz(iv), "veri" to yaz(veri))
  }

  fun coz(veri: String, sifre: String, tuz: String, iv: String, tur: Int): String? =
    try {
      String(makine(Cipher.DECRYPT_MODE, anahtar(sifre.toByteArray(Charsets.UTF_8), oku(tuz), tur), oku(iv)).doFinal(oku(veri)), Charsets.UTF_8)
    } catch (_: GeneralSecurityException) {
      null
    } catch (_: IllegalArgumentException) {
      null
    }

  private fun rastgele(n: Int) = ByteArray(n).also(SecureRandom()::nextBytes)

  private fun makine(yon: Int, anahtar: ByteArray, iv: ByteArray): Cipher =
    Cipher.getInstance("AES/GCM/NoPadding").apply {
      init(yon, SecretKeySpec(anahtar, "AES"), GCMParameterSpec(ETIKET, iv))
    }

  /** Hazır PBKDF2WithHmacSHA256 yalnız Android 8 ve sonrasında var; tek blokluk hesap burada, her sürümde aynı sonucu verir. */
  private fun anahtar(sifre: ByteArray, tuz: ByteArray, tur: Int): ByteArray {
    val mac = Mac.getInstance("HmacSHA256")
    mac.init(SecretKeySpec(sifre, "HmacSHA256"))
    var u = mac.doFinal(tuz + ByteBuffer.allocate(4).putInt(1).array())
    val toplam = u.copyOf()
    for (i in 1 until tur) {
      u = mac.doFinal(u)
      for (k in toplam.indices) toplam[k] = toplam[k] xor u[k]
    }
    return toplam
  }

  private fun yaz(b: ByteArray): String = Base64.encodeToString(b, Base64.NO_WRAP)
  private fun oku(s: String): ByteArray = Base64.decode(s, Base64.NO_WRAP)
}
