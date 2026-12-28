/*
 * Bütün simgeleri src/core/logo.ts içindeki çizimden üretir: npm run logo
 * Resimleri bilgisayardaki Chrome çizer (başka yerdeyse CHROME ile yolunu ver).
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { NAR_BOX, narHollow, narMark } from '../src/core/logo.ts';

const root = resolve(import.meta.dirname, '..');
const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((x) => x && existsSync(x));
if (!chrome) throw new Error('Chrome bulunamadı. CHROME değişkenine yolunu yaz.');
const BG = '#8c3552', PALE = '#d9a3b4', INK = '#271f22';
const svg = (inside, box = '0 0 1024 1024') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" style="display:block;width:100%;height:100%">${inside}</svg>`;
const square = (r = 0) => `<rect width="1024" height="1024" rx="${r}" fill="${BG}"/>`;
/** Meyveyi karenin tam ortasında büyütür ya da küçültür. */
const zoom = (k, inside) => `<g transform="translate(512 512) scale(${k}) translate(-512 -521)">${inside}</g>`;
const white = narMark('#fff', BG, PALE);

/* Paylaşım resmindeki halka: 28 günlük döngünün 17. günü. */
const ring = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * 2 * Math.PI, x = 890 + 210 * Math.sin(a), y = 315 - 210 * Math.cos(a);
  const dot = (r, more) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" ${more}/>`;
  if (i < 5) return dot(14, `fill="${BG}"`);
  if (i === 16) return dot(18, `fill="#fff" stroke="${INK}" stroke-width="4"`) + dot(9, `fill="${PALE}"`);
  return i < 16 ? dot(9, `fill="${PALE}"`) : i < 24 ? dot(9, `fill="#fff" stroke="${PALE}" stroke-width="2"`) : dot(13, `fill="#fff" stroke="${BG}" stroke-width="3" stroke-dasharray="5 3"`);
}).join('');
const font = (w) => `@font-face{font-family:F;font-weight:${w};src:url(${pathToFileURL(join(root, `docs/yazi/${w}.woff2`))})}`;
const share = `<style>${[400, 600, 700].map(font).join('')}b,p,h1{position:absolute;left:80px;margin:0;font-family:F;color:${INK}}</style>
<div style="position:absolute;inset:0;background:#f7e6eb"></div><svg style="position:absolute;inset:0" width="1200" height="630">${ring}</svg>
<div style="position:absolute;left:80px;top:78px;width:84px;height:84px;border-radius:22px;overflow:hidden">${svg(square() + zoom(1.12, white))}</div><b style="left:184px;top:90px;font:700 46px/60px F;letter-spacing:-.02em">Nar</b>
<h1 style="top:196px;font:700 72px/80px F;letter-spacing:-.025em">Döngün yalnız<br>telefonunda<br>kalsın.</h1><p style="top:452px;font:400 32px/44px F;color:#6a5e62">Hesap yok, reklam yok,<br>internet izni yok.</p>
<b style="left:690px;width:400px;top:232px;text-align:center;font:700 110px/120px F;color:${BG}">11</b><b style="left:690px;width:400px;top:350px;text-align:center;font:600 32px/44px F">gün kaldı</b>`;

const FILES = [
  ['assets/icon.png', 1024, svg(square() + zoom(1.12, white))],
  ['assets/android-icon-foreground.png', 1024, svg(zoom(0.8, white))], // telefon kenarları keser: çizim ortadaki güvenli dairede kalır
  ['assets/android-icon-monochrome.png', 1024, svg(zoom(0.8, narHollow(0.4)))],
  ['assets/notification.png', 96, svg(narHollow(0), NAR_BOX)],
  ['assets/splash-icon.png', 640, svg(narMark(BG, '#fff', PALE), NAR_BOX)],
  ['assets/splash-icon-dark.png', 640, svg(narMark('#e8a0b5', '#181416', '#a9647c'), NAR_BOX)],
  ['assets/favicon.png', 64, svg(square(230) + zoom(1.35, white))],
  ['docs/resim/simge.png', 180, svg(square() + zoom(1.12, white))],
  ['docs/resim/paylas.png', [1200, 630], share],
];
const temp = mkdtempSync(join(tmpdir(), 'nar-logo-'));
const draw = promisify(execFile);
try {
  for (const [i, [file, size, body]] of FILES.entries()) {
    const [w, h] = Array.isArray(size) ? size : [size, size];
    /* Chrome'un penceresi çok küçülemez: küçük resimler büyük çizilip ölçekle indirilir. */
    const scale = w < 640 ? w / 1024 : 1;
    const page = join(temp, `${i}.html`), out = join(temp, `${i}.png`);
    writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${w / scale}px;height:${h / scale}px;overflow:hidden}</style>${body}`);
    await draw(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', `--user-data-dir=${join(temp, 'profil')}`, '--allow-file-access-from-files', '--default-background-color=00000000', `--force-device-scale-factor=${scale}`, `--window-size=${w / scale},${h / scale}`, `--screenshot=${out}`, pathToFileURL(page).href]);
    const png = readFileSync(out), got = [png.readUInt32BE(16), png.readUInt32BE(20)];
    if (got[0] !== w || got[1] !== h) throw new Error(`${file}: ${w}x${h} beklenirken ${got.join('x')} çıktı.`);
    writeFileSync(join(root, file), png);
    console.log(`${file}  ${w}x${h}  ${png.length} bayt`);
  }
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
