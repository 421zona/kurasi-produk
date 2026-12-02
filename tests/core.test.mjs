import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createClip,
  copyTarget,
  filterClips,
  formatPrice,
  normalizeUrl,
  parseCommission,
  parsePrice,
  platformFromUrl,
  sanitizeImportedClips,
} from '../core.mjs';

test('normalizeUrl menerima link tanpa skema', () => {
  assert.equal(normalizeUrl('shopee.co.id/produk/abc'), 'https://shopee.co.id/produk/abc');
});

test('normalizeUrl menolak skema berbahaya', () => {
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'mailto:a@b.c', '', '   ']) {
    assert.throws(() => normalizeUrl(bad));
  }
});

test('platformFromUrl mengenali marketplace umum', () => {
  assert.equal(platformFromUrl('https://shopee.co.id/p/1'), 'Shopee');
  assert.equal(platformFromUrl('https://www.tokopedia.com/p/2'), 'Tokopedia');
  assert.equal(platformFromUrl('https://vt.tiktok.com/ZS123/'), 'TikTok Shop');
  assert.equal(platformFromUrl('https://lazada.co.id/p/3'), 'Lazada');
  assert.equal(platformFromUrl('https://contoh.com/p/4'), 'contoh');
  assert.equal(platformFromUrl('https://shp.ee/abc123'), 'Shopee');
});

test('parsePrice membaca format Rupiah', () => {
  assert.equal(parsePrice('Rp 189.000'), 189000);
  assert.equal(parsePrice('1.299.000'), 1299000);
  assert.equal(parsePrice(''), null);
  assert.equal(parsePrice('gratis'), null);
  assert.equal(formatPrice(189000), 'Rp189.000');
});

test('parseCommission membatasi 0-100 persen', () => {
  assert.equal(parseCommission('8%'), 8);
  assert.equal(parseCommission('12,5'), 12.5);
  assert.equal(parseCommission('150'), null);
  assert.equal(parseCommission(''), null);
});

test('copyTarget memakai link afiliasi bila valid', () => {
  const withAffiliate = createClip({url: 'https://shopee.co.id/p/1', affiliateUrl: 's.shopee.co.id/4ABC'});
  assert.equal(copyTarget(withAffiliate), 'https://s.shopee.co.id/4ABC');
  const without = createClip({url: 'https://shopee.co.id/p/1', affiliateUrl: 'javascript:alert(1)'});
  assert.equal(copyTarget(without), 'https://shopee.co.id/p/1');
});

test('createClip menyimpan affiliate dan komisi dengan aman', () => {
  const clip = createClip({url: 'https://tokopedia.com/p/2', commission: '8%', affiliateUrl: 'tokopedia.link/abc'});
  assert.equal(clip.affiliateUrl, 'https://tokopedia.link/abc');
  assert.equal(clip.commission, 8);
});

test('createClip mengisi judul dan harga default', () => {
  const clip = createClip({url: 'shopee.co.id/produk/abc', price: 'Rp 25.000'});
  assert.equal(clip.title, 'shopee.co.id');
  assert.equal(clip.price, 25000);
  assert.equal(clip.used, false);
  assert.equal(clip.platform, 'Shopee');
});

test('sanitizeImportedClips membuang entitas invalid dan menduplikasi URL', () => {
  const result = sanitizeImportedClips([
    {url: 'https://shopee.co.id/a', title: 'A', affiliateUrl: 's.shopee.co.id/x', commission: '8%'},
    {url: 'shopee.co.id/a', title: 'duplikat'},
    {url: 'javascript:alert(1)', title: 'jahat'},
    null,
    {url: 'https://tokopedia.com/b', note: '   '},
  ]);
  assert.equal(result.length, 2);
  assert.equal(result[0].title, 'A');
  assert.equal(result[0].affiliateUrl, 'https://s.shopee.co.id/x');
  assert.equal(result[0].commission, 8);
  assert.equal(result[1].platform, 'Tokopedia');
});

test('filterClips mencari teks dan mengurutkan terbaru', () => {
  const clips = [
    createClip({url: 'https://shopee.co.id/a', title: 'Earphone', createdAt: '2026-01-01T00:00:00Z'}),
    createClip({url: 'https://tokopedia.com/b', title: 'Tumbler', createdAt: '2026-02-01T00:00:00Z'}),
  ];
  assert.equal(filterClips(clips, {query: 'tumbler'}).length, 1);
  assert.equal(filterClips(clips, {platform: 'Shopee'}).length, 1);
  assert.equal(filterClips(clips)[0].title, 'Tumbler');
});
