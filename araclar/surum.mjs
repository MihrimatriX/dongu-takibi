/*
 * Yeni sürümü bu bilgisayarda çıkarır; GitHub Actions'a ihtiyaç duymaz.
 *
 *   npm run surum             denetler, derler, imzalar, GitHub Releases'e koyar
 *   npm run surum -- --dene   aynısını yapar ama yayınlamaz
 *
 * Çalışma klasörünü değil, son commit'i derler; yayınlamak için onun GitHub'a gönderilmiş olması gerekir. Bunu kısa yollu ayrı bir klasörde yapar, çünkü
 * Windows'un 260 karakter sınırı uzun yolda derlemeyi durdurur. Klasör silinebilir, gerekince yeniden oluşur.
 *
 * DONGU_DERLEME  derleme klasörü (Windows'ta C:\dongu-surum)
 * DONGU_IMZA     imza anahtarının klasörü (kullanıcı klasöründe Dongu-Imza-Anahtari)
 * DONGU_MIMARI   işlemci türleri (arm64-v8a,armeabi-v7a); bilgisayardaki sanal telefon için x86_64
 */
import { execFileSync, spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const win = process.platform === 'win32';
const root = join(import.meta.dirname, '..');
const work = process.env.DONGU_DERLEME || (win ? 'C:\\dongu-surum' : join(tmpdir(), 'dongu-surum'));
const keys = process.env.DONGU_IMZA || join(homedir(), 'Dongu-Imza-Anahtari');
const PHONES = 'arm64-v8a,armeabi-v7a';
const archs = process.env.DONGU_MIMARI || PHONES;
/* Telefonlara uymayan bir derleme hiçbir zaman yayınlanmaz. */
const trial = process.argv.includes('--dene') || archs !== PHONES;
if (!/^[\w,-]+$/.test(archs)) throw new Error(`DONGU_MIMARI okunamadı: ${archs}`);

const stop = (text) => {
  console.error(`\nDurdu: ${text}`);
  process.exit(1);
};
const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const started = Date.now();
const step = (text) => console.log(`\n[${Math.round((Date.now() - started) / 1000)} sn] ${text}`);
/** Komutu çalıştırır. Uzun çıktısı dosyaya yazılır, yalnız hata olursa sonu gösterilir. */
const run = (name, command, { cwd = work, env } = {}) =>
  new Promise((done, fail) => {
    const p = spawn(command, { cwd, shell: true, env: { ...process.env, CI: '1', EXPO_NO_TELEMETRY: '1', ...env } });
    const out = [];
    p.stdout.on('data', (x) => out.push(x));
    p.stderr.on('data', (x) => out.push(x));
    p.on('error', fail);
    p.on('close', (code) => {
      const text = Buffer.concat(out).toString('utf8');
      const log = join(work, `${name}.log`);
      writeFileSync(log, text);
      if (code) fail(new Error(`${name} ${code} koduyla bitti (${log})\n${text.split('\n').slice(-40).join('\n')}`));
      else done(text);
    });
  });

/* --- Hazırlık --- */
const sdk = process.env.ANDROID_HOME || (win ? join(process.env.LOCALAPPDATA ?? '', 'Android', 'Sdk') : '');
if (!sdk || !existsSync(join(sdk, 'build-tools'))) stop('Android SDK bulunamadı, ANDROID_HOME değerini ayarla.');
const java = process.env.JAVA_HOME;
if (!java) stop('JAVA_HOME ayarlı değil, JDK 17 kur.');
const byVersion = (a, b) => a.localeCompare(b, 'en', { numeric: true });
const tools = join(sdk, 'build-tools', readdirSync(join(sdk, 'build-tools')).sort(byVersion).at(-1));

if (git(root, 'branch', '--show-current') !== 'main') stop('Sürüm yalnız main dalından çıkar.');
if (git(root, 'status', '--porcelain')) stop('Kaydedilmemiş değişiklik var. Önce commit et.');
git(root, 'fetch', '--quiet', '--tags', 'origin', 'main');
const sha = git(root, 'rev-parse', 'HEAD');
if (!trial && sha !== git(root, 'rev-parse', 'origin/main')) stop('main GitHub’dakiyle aynı değil. Önce git push (ya da git pull) yap.');

/* --- İmza anahtarı: bir kez oluşur, sonra hep aynısı kullanılır --- */
const keyFile = join(keys, 'dongu-imza.p12');
const passFile = join(keys, 'parola.txt');
if (!existsSync(keyFile)) {
  if (git(root, 'tag', '--list', 'v*')) stop(`Daha önce sürüm çıkmış ama anahtar ${keyFile} yerinde yok. Yedeğinden geri koy; yeni anahtarla çıkan sürüm eskisinin üstüne kurulmaz.`);
  mkdirSync(keys, { recursive: true, mode: 0o700 });
  if (!existsSync(passFile)) writeFileSync(passFile, randomBytes(24).toString('base64url'), { mode: 0o600 });
  execFileSync(join(java, 'bin', win ? 'keytool.exe' : 'keytool'), [
    '-genkeypair', '-storetype', 'PKCS12', '-keystore', keyFile, '-alias', 'dongu', '-keyalg', 'RSA', '-keysize', '4096',
    '-validity', '10000', '-dname', 'CN=Dongu takibi', '-storepass:file', passFile,
  ], { stdio: 'pipe' });
  console.log(`İmza anahtarı oluştu: ${keys}\nBu klasörü güvenli bir yere yedekle. Kaybolursa kurulu uygulamalar bir daha güncellenemez.`);
}
if (!existsSync(passFile)) stop(`${passFile} yok. Anahtarın şifresini bu dosyaya yaz.`);
const pass = readFileSync(passFile, 'utf8').trim();

/* --- Derleme klasörü: son commit'in kopyası --- */
step(`Kaynak hazırlanıyor: ${work}`);
if (!existsSync(join(work, '.git'))) {
  if (existsSync(work) && readdirSync(work).length) stop(`${work} dolu ve bu betiğin klasörü değil. DONGU_DERLEME ile başka bir yer ver.`);
  git(root, 'clone', '--quiet', '--no-checkout', root, work);
}
git(work, 'fetch', '--quiet', '--force', root, '+refs/heads/main:refs/remotes/origin/main', '+refs/tags/*:refs/tags/*');
git(work, 'checkout', '--quiet', '--force', '--detach', sha);
/* node_modules ve android yok sayılan klasörlerdir; ilkini npm ci, ikincisini prebuild yeniler. */
git(work, 'clean', '--quiet', '-fd');
const version = /Sürüm (\S+)/.exec(await run('surum', 'node .github/surum.mjs'))?.[1];
if (!version) stop('Sürüm numarası okunamadı.');
console.log(`Sürüm ${version}, ${sha.slice(0, 7)}`);

step('Paketler kuruluyor');
await run('npm', 'npm ci --no-audit --no-fund');

step('Tipler ve testler denetleniyor, Android projesi oluşturuluyor');
const [, test] = await Promise.all([
  run('tip', 'npm run check'),
  run('test', 'npm test'),
  run('prebuild', 'npx expo prebuild --platform android --no-install --clean'),
]);
console.log(test.split('\n').filter((x) => /^\S* ?(tests|pass|fail) \d+/.test(x)).join('\n'));

step(`APK derleniyor (${archs}); ilk seferde uzun sürer`);
await run('gradle', `"${join(work, 'android', win ? 'gradlew.bat' : 'gradlew')}" :app:assembleRelease --no-daemon --parallel --build-cache --console=plain -PreactNativeArchitectures=${archs} -Pexpo.useLegacyPackaging=true`, {
  cwd: join(work, 'android'),
  env: { ANDROID_HOME: sdk, 'ORG_GRADLE_PROJECT_expo.android.cmakeObjectPathMax': '0' },
});

step('İmzalanıyor');
const out = join(root, 'dist');
mkdirSync(out, { recursive: true });
const name = `dongu-takibi-${version}${archs === PHONES ? '' : `-${archs}`}.apk`;
const apk = join(out, name);
const jar = (...args) => execFileSync(join(java, 'bin', win ? 'java.exe' : 'java'), ['-jar', join(tools, 'lib', 'apksigner.jar'), ...args], { encoding: 'utf8', env: { ...process.env, SIFRE: pass } });
jar('sign', '--ks', keyFile, '--ks-type', 'PKCS12', '--ks-key-alias', 'dongu', '--ks-pass', 'env:SIFRE', '--v4-signing-enabled', 'false', '--out', apk, join(work, 'android', 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk'));
const cert = jar('verify', '--print-certs', apk);
if (!cert.includes('CN=Dongu takibi')) stop(`Beklenmeyen imza:\n${cert}`);
const sum = createHash('sha256').update(readFileSync(apk)).digest('hex');
writeFileSync(`${apk}.sha256`, `${sum}  ${name}\n`);
const notes = join(out, `notlar-${version}.md`);
copyFileSync(join(work, 'notlar.md'), notes);
console.log(`${apk}\nsha256 ${sum}\n${/SHA-256 digest: \S+/.exec(cert)?.[0] ?? ''}`);

if (trial) {
  step('Bitti. Deneme olduğu için yayınlanmadı.');
} else {
  step('GitHub Releases’e konuyor');
  console.log(execFileSync('gh', ['release', 'create', `v${version}`, apk, `${apk}.sha256`, '--target', sha, '--title', `Döngü takibi ${version}`, '--notes-file', notes, '--latest'], { cwd: root, encoding: 'utf8' }).trim());
  step('Bitti.');
}
