// Uji alur utama app.js lewat browser sungguhan pada lebar 360 px.
import test, {after, before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {startServer, launchBrowser, openApp, addClip, horizontalOverflow} from './helpers.mjs';

let server;
let browser;

before(async () => {
  server = await startServer();
  browser = await launchBrowser();
});

after(async () => {
  await browser?.close();
  await server?.close();
});

test('alur 1: tampilan kosong saat belum ada clip', async () => {
  const {context, page, errors} = await openApp(browser, server.url);
  try {
    assert.equal(await page.textContent('#counter'), '0 dari 0 clip');
    assert.equal(await page.isVisible('#empty-state'), true);
    assert.equal(await page.locator('#clip-list .clip').count(), 0);
    const {scrollWidth, clientWidth} = await horizontalOverflow(page);
    assert.ok(scrollWidth <= clientWidth, `gulir menyamping: ${scrollWidth} > ${clientWidth}`);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('alur 2: tambah clip lalu tetap ada setelah muat ulang', async () => {
  const {context, page, errors} = await openApp(browser, server.url);
  try {
    await addClip(page, {
      url: 'https://shopee.co.id/produk-uji-1',
      title: 'Lampu Meja Uji',
      price: 'Rp189.000',
      category: 'Elektronik',
    });
    await page.waitForSelector('#clip-list .clip');
    assert.equal(await page.textContent('#counter'), '1 dari 1 clip');
    assert.equal(await page.isVisible('#empty-state'), false);
    const clip = page.locator('#clip-list .clip').first();
    assert.match(await clip.locator('.clip__title').textContent(), /Lampu Meja Uji/);
    assert.match(await clip.locator('.clip__meta').textContent(), /Rp189\.000/);
    assert.match(await clip.locator('.badge').textContent(), /Shopee/);
    assert.match(await page.textContent('#status'), /Clip tersimpan: Shopee/);
    const {scrollWidth, clientWidth} = await horizontalOverflow(page);
    assert.ok(scrollWidth <= clientWidth, `gulir menyamping: ${scrollWidth} > ${clientWidth}`);

    await page.reload({waitUntil: 'load'});
    await page.waitForFunction(() => window.__kurasiReady === true);
    assert.equal(await page.textContent('#counter'), '1 dari 1 clip');
    assert.equal(await page.locator('#clip-list .clip').count(), 1);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('alur 3: hapus clip lalu Urungkan mengembalikannya', async () => {
  const {context, page, errors} = await openApp(browser, server.url);
  try {
    await addClip(page, {url: 'https://tokopedia.com/produk-uji-2', title: 'Rak Dapur Uji'});
    await page.waitForSelector('#clip-list .clip');

    await page.locator('#clip-list .clip button', {hasText: 'Hapus'}).first().click();
    assert.equal(await page.locator('#clip-list .clip').count(), 0);
    assert.equal(await page.textContent('#counter'), '0 dari 0 clip');
    assert.equal(await page.isVisible('#empty-state'), true);
    assert.match(await page.textContent('#status'), /Clip dihapus/);

    await page.locator('#status button', {hasText: 'Urungkan'}).click();
    assert.equal(await page.locator('#clip-list .clip').count(), 1);
    assert.equal(await page.textContent('#counter'), '1 dari 1 clip');
    assert.match(await page.textContent('#status'), /Clip dikembalikan/);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('alur 4: Ekspor JSON mengunduh berkas berisi clip', async () => {
  const {context, page, errors} = await openApp(browser, server.url);
  try {
    await addClip(page, {url: 'https://shopee.co.id/produk-uji-3', title: 'Botol Minum Uji'});
    await page.waitForSelector('#clip-list .clip');

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#export'),
    ]);
    assert.match(download.suggestedFilename(), /^kurasi-produk-\d{4}-\d{2}-\d{2}\.json$/);
    const isi = JSON.parse(await fs.readFile(await download.path(), 'utf8'));
    assert.equal(isi.version, 1);
    assert.equal(isi.clips.length, 1);
    assert.equal(isi.clips[0].title, 'Botol Minum Uji');
    assert.match(await page.textContent('#status'), /Data diekspor/);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('alur 5: Impor JSON menambah clip baru, menolak duplikat dan berkas bukan JSON', async () => {
  const {context, page, errors} = await openApp(browser, server.url);
  try {
    await addClip(page, {url: 'https://shopee.co.id/produk-uji-4', title: 'Clip Lama'});
    await page.waitForSelector('#clip-list .clip');

    const cadangan = {
      version: 1,
      clips: [
        {url: 'https://shopee.co.id/produk-uji-4', title: 'Clip Lama'},
        {url: 'https://www.lazada.co.id/produk-uji-5', title: 'Clip Impor Baru', price: 75000},
      ],
    };
    await page.setInputFiles('#import-file', {
      name: 'cadangan.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(cadangan)),
    });
    await page.waitForFunction(() => document.querySelector('#counter')?.textContent === '2 dari 2 clip');
    assert.match(await page.textContent('#status'), /1 clip baru diimpor/);
    assert.equal(await page.locator('#clip-list .clip').count(), 2);

    await page.setInputFiles('#import-file', {
      name: 'rusak.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{bukan json'),
    });
    await page.waitForFunction(() => /bukan JSON/.test(document.querySelector('#status')?.textContent || ''));
    assert.equal(await page.textContent('#counter'), '2 dari 2 clip');
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('alur 6: Cari dan saring status menyaring daftar', async () => {
  const {context, page, errors} = await openApp(browser, server.url);
  try {
    await addClip(page, {url: 'https://shopee.co.id/produk-uji-6', title: 'Saringan Kopi', category: 'Dapur'});
    await page.waitForSelector('#clip-list .clip');
    await addClip(page, {url: 'https://www.tokopedia.com/produk-uji-7', title: 'Kabel Data', category: 'Elektronik'});
    await page.waitForFunction(() => document.querySelector('#counter')?.textContent === '2 dari 2 clip');

    await page.fill('#search', 'kopi');
    await page.waitForFunction(() => document.querySelector('#counter')?.textContent === '1 dari 2 clip');
    assert.equal(await page.locator('#clip-list .clip').count(), 1);

    await page.fill('#search', '');
    await page.selectOption('#category-filter', 'Elektronik');
    await page.waitForFunction(() => document.querySelector('#counter')?.textContent === '1 dari 2 clip');
    assert.match(await page.locator('#clip-list .clip .clip__title').textContent(), /Kabel Data/);

    await page.locator('#clip-list .clip button', {hasText: /Status|→|Konten/}).first().click();
    await page.waitForFunction(() => /Status: /.test(document.querySelector('#status')?.textContent || ''));
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});
