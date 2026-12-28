# Döngü takibi

Regl, hamilelik ve duygu durumunu telefonda tutan, internetsiz çalışan uygulama. React Native (Expo 58, TypeScript) ile yazıldı.

![Döngü takibi: döngün yalnız telefonunda kalsın](docs/resim/paylas.png)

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
| `docs` | Tanıtım sayfası ve gizlilik politikası (GitHub Pages) |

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
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
${env:ORG_GRADLE_PROJECT_expo.android.cmakeObjectPathMax} = "0"
npm ci
npx expo run:android --variant release
```

Uygulama telefona kurulup açılır. Dosyanın kendisi `android\app\build\outputs\apk\release` klasöründedir.

- Klasör yolu kısa kalsın (`C:\dongu` gibi) ve `cmakeObjectPathMax` satırı atlanmasın. İkisi de Windows'un 260 karakter sınırı içindir; satır olmazsa derleme `ninja: error: mkdir(...)` ile durur.
- `--variant release` gereklidir. `INTERNET` izni kapalı olduğu için geliştirme sürümü Metro'ya bağlanamaz. Kod geliştirirken `app.json` içindeki `blockedPermissions` listesinden `android.permission.INTERNET` satırını geçici olarak çıkar.
- Widget, dosyaya kaydetme ve şifreli yedek kendi yerel kodunu kullanır, bu yüzden Expo Go içinde görünmez.

Kod denetimleri: `npm run check` ve `npm test`.

## Yeni sürüm

`main` dalında uygulama her değiştiğinde GitHub Actions denetler, APK derler, imzalar ve **Releases** altına koyar. README ya da `docs` değişince yeni sürüm çıkmaz.

- Son hane kendiliğinden artar: v1.0.3'ten sonra v1.0.4.
- Büyük bir değişiklikte `app.json` içindeki `version` elle yükseltilir (`1.1.0` gibi), sonraki sürüm onunla çıkar.
- Sürüm çıkarmadan göndermek için gönderim notuna `[skip ci]` eklenir.
- Sürüm notları gönderim notlarından oluşur.

### İmza anahtarı (bir kez)

Anahtar tanımlı değilse APK yine derlenir (**Actions > Sürüm > Artifacts**) ama Releases'e konmaz: o dosya herkeste bulunan deneme anahtarıyla imzalıdır, dağıtılmamalıdır.

Depo klasöründe, PowerShell'de:

```powershell
& "$env:JAVA_HOME\bin\keytool.exe" -genkeypair -storetype PKCS12 -keystore "$HOME\dongu-imza.p12" -alias dongu -keyalg RSA -keysize 4096 -validity 10000 -dname "CN=Dongu takibi"
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$HOME\dongu-imza.p12")) | gh secret set ANDROID_KEYSTORE_BASE64
gh secret set ANDROID_KEYSTORE_PASSWORD
```

İlk komut bir şifre belirletir, sonuncusu aynı şifreyi sorar. `dongu-imza.p12` dosyasını ve şifresini güvenli bir yerde sakla: kaybolursa kurulu uygulamalar bir daha güncellenemez.

Bilgisayarda derlenen uygulama başka bir anahtarla imzalıdır. Releases'teki dosya onun üstüne kurulmaz; önce uygulamadan yedek al, uygulamayı kaldır, yenisini kur, yedeği geri yükle.

## Tanıtım sayfası

`docs` klasöründe hazır, bilgisayarda `docs/index.html` açılarak görülür. GitHub, ücretsiz planda yalnız herkese açık depoların sayfasını yayınlar. Depo herkese açılınca (ya da GitHub Pro ile) **Settings > Pages > Deploy from a branch** altında `main` ve `/docs` seçilir; adresi `https://mihrimatrix.github.io/dongu-takibi/` olur.

## Google Play

1. Kendi imza anahtarını oluştur (`eas.json` hazır).
2. Play'in sağlık uygulaması beyanını doldur. Gizlilik politikası, tanıtım sayfası yayınlanınca `https://mihrimatrix.github.io/dongu-takibi/gizlilik.html` adresinde olur.
