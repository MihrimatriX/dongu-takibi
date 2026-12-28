# Nar

Regl, hamilelik ve duygu takibi. Her şeyi telefonda tutar, internetsiz çalışır. React Native (Expo 58, TypeScript) ile yazıldı.

![Nar: döngün yalnız telefonunda kalsın](docs/resim/paylas.png)

## Ne yapar

- **Bugün:** hafta şeridi, halka ve kalan gün, evreye göre öneriler, tek dokunuşla kayıt, önceki döngülerinde aynı gün yazdıkların. Kartlar sıralanır ve gizlenir.
- **Kayıt:** kanama, ağrı, ruh hali, enerji, akıntı, cinsellik, 19 hazır belirti, uyku, su, kilo, bazal ısı, not.
- **Takvim:** geçmiş ve beklenen günler, dokunarak toplu işaretleme, randevular. **Günlük** bütün kayıtları listeler ve içinde arar.
- **Analiz:** olağan aralıklarla karşılaştıran döngü karnesi, bu döngü ile geçen döngü, evrelere göre belirtiler, duygu, ölçü grafikleri, kayıt düzeni.
- **Rehber:** 19 kısa yazı, içinde arama, her yazının altında kaynağı. İnternet gerekmez.
- **Hamilelik takvimi:** hafta hafta bilgi, kontroller, randevular, hazırlık listesi, uyarı işaretleri.
- **Kişiselleştirme:** altı tek renk, tek dokunuşla değişen aydınlık ve karanlık tema, kendi belirti ve duygu listen, birden çok ilaç, sayılı ya da evet/hayır takipler, bildirim metni.
- **Gizlilik:** 4 haneli şifre, parmak izi ya da yüz, son uygulamalarda ekranı gizleme.
- **Hatırlatma:** regl, belirti, ilaç, randevu ve akşam sorusu. Akşam sorusu bildirimdeki beş yüzden birine dokunarak, uygulama açılmadan cevaplanır.
- **Yedek:** seçilen klasöre kendiliğinden (her gün, haftada bir ya da ayda bir, şifreli, son 4 yedek) ya da elle dosya olarak. Doktor için özet, PDF olarak da çıkar.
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
| `modules/dosya` | Dosya ve klasöre kaydetme, yedek şifreleme (Kotlin) |
| `modules/bildirim` | Bildirimdeki beş yüz ve dokunuşu (Kotlin) |
| `araclar` | Sürüm çıkaran ve simgeleri üreten betikler, saat seçicinin renk eklentisi |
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
- Widget, bildirimdeki yüzler, dosyaya kaydetme ve şifreli yedek kendi yerel kodunu kullanır, bu yüzden Expo Go içinde görünmez.

Kod denetimleri: `npm run check` ve `npm test`.

Logonun çizimi `src/core/logo.ts` içindedir. Değişince `npm run logo` uygulama simgesini, açılış ekranını, bildirim simgesini ve sitedeki resimleri yeniden üretir (Chrome gerekir).

## Yeni sürüm

Değişiklikler commit edilip `main`'e gönderildikten sonra, depo klasöründe:

```powershell
npm run surum
```

Tipleri ve testleri denetler, APK'yı derler, imzalar ve GitHub'da **Releases** altına koyar. Her şey bu bilgisayarda olur, ücretli bir hizmet gerekmez. İlk seferde uzun sürer, sonrakiler kısadır.

- Yayınlamadan denemek için: `npm run surum -- --dene`. APK `dist` klasöründe kalır.
- Son hane kendiliğinden artar: v1.0.3'ten sonra v1.0.4. Büyük bir değişiklikte `app.json` içindeki `version` elle yükseltilir (`1.1.0` gibi), sonraki sürüm onunla çıkar.
- Sürüm notları commit mesajlarındaki `- ` ile başlayan satırlardan, yoksa başlıklardan oluşur.
- Depo, klasör ve paket adları (`dongu-takibi`, `app.dongutakibi`) eski adı taşır. Paket adı değişirse telefon uygulamayı başka bir uygulama sayar ve üstüne kurmaz.
- Derleme `C:\dongu-surum` klasöründe yapılır. Silinebilir, gerekince yeniden oluşur.
- Gerekenler yukarıdaki derleme bölümündekilerle aynıdır; yayınlamak için ayrıca GitHub CLI ister (`winget install GitHub.cli`, sonra `gh auth login`).

### İmza anahtarı

İlk sürümde kendiliğinden oluşur ve kullanıcı klasöründeki `Dongu-Imza-Anahtari` içinde durur: `dongu-imza.p12` anahtar, `parola.txt` şifresi. Depoya girmez.

**Bu klasörü güvenli bir yere yedekle.** Kaybolursa kurulu uygulamalar bir daha güncellenemez.

Anahtar 1.2.1'de yenilendi, ilki kayboldu. 1.2.0 ve öncesinin üstüne yeni sürüm kurulmaz: uygulamadan yedek al, uygulamayı kaldır, yenisini kur, yedeği geri yükle.

`npx expo run:android` ile kurulan uygulama başka bir anahtarla imzalıdır. Releases'teki dosya onun üstüne kurulmaz; önce uygulamadan yedek al, uygulamayı kaldır, yenisini kur, yedeği geri yükle.

### GitHub'da derlemek istersen

**Actions > Sürüm > Run workflow** aynı işi GitHub'ın makinelerinde yapar. Hesabın ödeme durumu buna izin vermiyorsa çalışmaz. İmzalayıp yayınlaması için anahtarın bir kez tanımlanması gerekir:

```powershell
$k = "$HOME\Dongu-Imza-Anahtari"
[Convert]::ToBase64String([IO.File]::ReadAllBytes("$k\dongu-imza.p12")) | gh secret set ANDROID_KEYSTORE_BASE64
Get-Content "$k\parola.txt" -Raw | gh secret set ANDROID_KEYSTORE_PASSWORD
```

## Tanıtım sayfası

`docs` klasöründe hazır, bilgisayarda `docs/index.html` açılarak görülür. GitHub, ücretsiz planda yalnız herkese açık depoların sayfasını yayınlar. Depo herkese açılınca (ya da GitHub Pro ile) **Settings > Pages > Deploy from a branch** altında `main` ve `/docs` seçilir; adresi `https://mihrimatrix.github.io/dongu-takibi/` olur.

## Google Play

Google Play ücretli bir geliştirici hesabı ister; uygulamayı kullanmak ya da paylaşmak için gerekmez. İstersen:

1. `eas.json` hazır, yükleme anahtarı olarak yukarıdaki anahtar kullanılabilir.
2. Play'in sağlık uygulaması beyanını doldur. Gizlilik politikası, tanıtım sayfası yayınlanınca `https://mihrimatrix.github.io/dongu-takibi/gizlilik.html` adresinde olur.
