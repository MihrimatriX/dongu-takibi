/*
 * Yeni sürümün numarasını verir, app.json'a yazar, sürüm notlarını hazırlar. Kendi başına çalıştırılmaz: `npm run surum`
 * (araclar/surum.mjs) ve GitHub Actions onu deponun ayrı bir kopyasında çağırır, app.json'daki değişiklik geri gönderilmez.
 *
 * Son etiketten sonra son hane kendiliğinden bir artar (v1.0.3 → 1.0.4). Büyük bir değişiklikte
 * app.json içindeki `version` elle yükseltilir (1.1.0 gibi); etiketlerden büyükse o kullanılır.
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const lines = (text) => text.split('\n').filter(Boolean);
const read = (text) => /^v?(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(text)?.slice(1).map(Number);
/** Android'in karşılaştırdığı sayı; her sürümde büyümek zorundadır. */
const codeOf = ([a, b, c]) => a * 1_000_000 + b * 1_000 + c;

const app = JSON.parse(readFileSync('app.json', 'utf8'));
const wanted = read(app.expo.version);
if (!wanted) throw new Error(`app.json içindeki sürüm okunamadı: ${app.expo.version}`);

const here = lines(git('tag', '--points-at', 'HEAD')).find(read);
if (here) throw new Error(`Bu gönderim zaten ${here} olarak yayınlandı`);

const last = lines(git('tag', '--list', 'v*')).filter(read).sort((a, b) => codeOf(read(a)) - codeOf(read(b))).at(-1);
const old = last && read(last);
const next = !old || codeOf(wanted) > codeOf(old) ? wanted : [old[0], old[1], old[2] + 1];
const version = next.join('.');

app.expo.version = version;
app.expo.android.versionCode = codeOf(next);
writeFileSync('app.json', `${JSON.stringify(app, null, 2)}\n`);

/* Commit mesajında "- " ile başlayan satırlar varsa onlar, yoksa başlığı yazılır. */
const changes = git('log', '--reverse', '--no-merges', '--max-count=50', '--format=%B%x00', last ? `${last}..HEAD` : 'HEAD').split('\0').flatMap((x) => {
  const all = lines(x.trim());
  const points = all.filter((l) => l.startsWith('- ')).map((l) => l.slice(2));
  return points.length ? points : all.slice(0, 1);
});
writeFileSync('notlar.md', [
  '## Değişenler',
  '',
  ...changes.map((x) => `- ${x.replace(/\s*\[skip ci\]/g, '')}`),
  '',
  '## Kurulum',
  '',
  `Telefonunda \`nar-${version}.apk\` dosyasını indirip aç. Android 7.0 ve sonrası gerekir. Üstüne kurulur, kayıtların durur; yine de önce yedek al.`,
  '',
  /* 1.2.1'de imza anahtarı değişti; Android farklı imzalı dosyayı eskisinin üstüne kurmaz. */
  '**1.2.0 ya da daha eskisi kuruluysa üstüne kurulmaz.** Bir kez şunu yap: Ayarlar’dan yedek al, dosyanın telefonda durduğunu gör, Nar’ı kaldır, bunu kur, ilk ekranda “Yedeğim var” ile geri yükle, Hatırlatıcılar’dan bildirim iznini yeniden ver.',
  '',
].join('\n'));

console.log(`Sürüm ${version} (${codeOf(next)})`);
if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `surum=${version}\n`);
