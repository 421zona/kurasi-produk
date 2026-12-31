// Pembantu uji browser: server statis lokal + peluncur Chromium Playwright.
// Tidak memakai paket baru: Playwright dicari dari yang sudah terpasang di mesin.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

export function startServer() {
  const server = http.createServer((req, res) => {
    const rawPath = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const relative = rawPath === '/' ? 'index.html' : rawPath.slice(1);
    const file = path.resolve(ROOT, relative);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, {'content-type': 'text/plain'});
      res.end('tidak ada');
      return;
    }
    res.writeHead(200, {'content-type': TYPES[path.extname(file)] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const {port} = server.address();
      resolve({url: `http://127.0.0.1:${port}`, close: () => new Promise((done) => server.close(done))});
    });
  });
}

async function loadPlaywright() {
  const candidates = [
    process.env.KURASI_PLAYWRIGHT,
    'playwright',
    '/opt/data/work/Reels-studio/node_modules/playwright/index.mjs',
    '/opt/data/work/lbp-reels-studio/node_modules/playwright/index.mjs',
    '/opt/data/work/Vibecode/node_modules/playwright/index.mjs',
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return await import(candidate);
    } catch {
      // coba calon berikutnya
    }
  }
  throw new Error('Playwright tidak ditemukan. Pasang Playwright atau set KURASI_PLAYWRIGHT ke index.mjs-nya.');
}

function chromiumExecutable(pw) {
  const list = [process.env.KURASI_CHROMIUM];
  try {
    list.push(pw.chromium.executablePath());
  } catch {
    // abaikan
  }
  for (const dir of ['/opt/hermes/tools']) {
    try {
      for (const name of fs.readdirSync(dir)) {
        if (/^chromium-/.test(name)) list.push(path.join(dir, name, 'chrome-linux64', 'chrome'));
      }
    } catch {
      // abaikan
    }
  }
  return list.find((file) => file && fs.existsSync(file));
}

export async function launchBrowser() {
  const pw = await loadPlaywright();
  const executablePath = chromiumExecutable(pw);
  return pw.chromium.launch({
    ...(executablePath ? {executablePath} : {}),
    args: ['--no-sandbox'],
  });
}

export async function openApp(browser, baseUrl) {
  const context = await browser.newContext({
    viewport: {width: 360, height: 740},
    acceptDownloads: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(baseUrl, {waitUntil: 'load'});
  await page.waitForFunction(() => window.__kurasiReady === true);
  return {context, page, errors};
}

export async function addClip(page, {url, title, price, category} = {}) {
  await page.fill('#product-url', url ?? 'https://shopee.co.id/produk-uji-1');
  if (title) await page.fill('#product-title', title);
  if (price) await page.fill('#product-price', price);
  if (category) await page.selectOption('#product-category', category);
  await page.click('#clip-form button[type="submit"]');
}

export async function horizontalOverflow(page) {
  return page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
}
