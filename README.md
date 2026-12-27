# Döngü takibi

Regl, hamilelik ve duygu durumunu telefonda tutan, internetsiz çalışan uygulama. React Native (Expo 58, TypeScript) ile yazıldı.

## Ne yapar

- **Bugün:** halka ve kalan gün, hızlı işaretleme, duygu, belirtiler, ilaçlar, kendi takiplerin. Kartlar sıralanır ve gizlenir.
- **Takvim:** geçmiş ve beklenen günler, dokunarak toplu işaretleme, randevular.
- **Analiz:** döngü ve regl uzunluğu, belirtiler, duygu, kendi takiplerin.
- **Hamilelik takvimi:** hafta hafta bilgi, kontroller, randevular, hazırlık listesi, uyarı işaretleri.
- **Kişiselleştirme:** altı tek renk, açık ve koyu görünüm, kendi belirti ve duygu listen, birden çok ilaç, sayılı ya da evet/hayır takipler, bildirim metni.
- **Gizlilik:** 4 haneli şifre, parmak izi ya da yüz, son uygulamalarda ekranı gizleme.
- **Yedek:** telefona dosya olarak, istersen şifreli. Doktor için özet, PDF olarak da çıkar.
- **Widget:** halka, yedi gün, ay takvimi, günün hatırlatmaları, duygu. Konu başlangıçta gizlidir.

## Veri nerede durur

Her şey yalnız telefonda, uygulamanın kendi SQLite kaydında durur. `INTERNET` izni derlemeden çıkarılmıştır, Android'in bulut yedeği kapalıdır (`allowBackup: false`). Hesap, reklam ve ölçüm yoktur. Ekran şifresi uygulamayı kilitler, telefondaki kaydı ayrıca şifrelemez.

Tahminler kendi geçmişinin ortalamasıdır. Tıbbi tavsiye ya da korunma yöntemi değildir.

## Klasörler

| Yer | İçinde |
| --- | --- |
| `src/core` | Hesaplar, kayıt biçimi, tahmin, hatırlatma planı. Ekrandan ve telefondan bağımsız, testleri `test/` içinde |
| `src/store.ts` | Uygulamanın durumu, kaydetme, geri alma, kilit |
| `src/screens`, `src/sheets`, `src/ui` | Ekranlar, açılan pencereler, ortak parçalar |
| `src/widget` | Ana ekran widget'ları |
| `src/platform` | Telefonla konuşan ince katman |
| `modules/dosya` | Dosya kaydetme ve yedek şifreleme (Kotlin) |

## Kendi bilgisayarında derleme (Windows)

Bir kez kurulacaklar:

- Node.js 24 (en az 22.13)
- JDK 17: `winget install Microsoft.OpenJDK.17` (`JAVA_HOME` değerini kendisi ayarlar)
- Android Studio, kurulumda **Standard** seçilir ve lisanslar kabul edilir. **Settings > Languages & Frameworks > Android SDK** içinde **Android SDK Platform 37.0** işaretli olmalı.

Telefonda **USB hata ayıklama** açılır, telefon kabloyla bağlanır. Sonra yeni bir PowerShell penceresinde:

```powershell
cd C:\
git clone https://github.com/MihrimatriX/dongu-takibi.git dongu
cd dongu
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
npm ci
npx expo run:android --variant release
```

Uygulama telefona kurulup açılır. Dosyanın kendisi `android\app\build\outputs\apk\release` klasöründedir.

- Klasör yolu kısa kalsın (`C:\dongu` gibi). Uzun yolda Windows'un 260 karakter sınırı derlemeyi durdurur.
- `--variant release` gereklidir. `INTERNET` izni kapalı olduğu için geliştirme sürümü Metro'ya bağlanamaz. Kod geliştirirken `app.json` içindeki `blockedPermissions` listesinden `android.permission.INTERNET` satırını geçici olarak çıkar.
- Widget, dosyaya kaydetme ve şifreli yedek kendi yerel kodunu kullanır, bu yüzden Expo Go içinde görünmez.

Kod denetimleri: `npm run check` ve `npm test`.

## Kurulabilir dosya

`main` dalına her gönderimde GitHub Actions bir APK üretir (**Actions > APK > Artifacts**). Bu dosya Expo'nun deneme anahtarıyla imzalıdır, kendi telefonun için yeterlidir.

Google Play'e koymadan önce:

1. Kendi imza anahtarını oluştur (`eas.json` hazır).
2. Play'in sağlık uygulaması beyanını ve gizlilik politikasını doldur.
