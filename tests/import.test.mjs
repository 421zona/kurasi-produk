import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAX_IMPORT_BYTES,
  assertImportSize,
  formatFileSize,
  parseImportPayload,
  sanitizeImportedClips,
} from '../core.mjs';

test('berkas lebih dari 1 MB ditolak dengan pesan jelas', () => {
  const tooBig = 'x'.repeat(MAX_IMPORT_BYTES + 1);
  assert.throws(
    () => parseImportPayload(tooBig),
    (error) => /terlalu besar/i.test(error.message) && /1 MB/.test(error.message),
  );
  assert.throws(() => assertImportSize(MAX_IMPORT_BYTES + 1), /terlalu besar/i);
  assert.doesNotThrow(() => assertImportSize(MAX_IMPORT_BYTES));
  assert.equal(formatFileSize(2 * 1024 * 1024), '2,0 MB');
});

test('berkas bukan JSON ditolak', () => {
  assert.throws(() => parseImportPayload('ini cuma teks biasa'), /bukan JSON/i);
  assert.throws(() => parseImportPayload('{"clips": ['), /bukan JSON/i);
  assert.throws(() => parseImportPayload('   '), /kosong|bukan JSON/i);
});

test('berkas JSON sah tetap masuk', () => {
  const payload = JSON.stringify({
    version: 1,
    clips: [{url: 'https://shopee.co.id/p/1', title: 'Panci'}],
  });
  const clips = sanitizeImportedClips(parseImportPayload(payload));
  assert.equal(clips.length, 1);
  assert.equal(clips[0].title, 'Panci');
  assert.equal(clips[0].platform, 'Shopee');
  assert.equal(clips[0].url, 'https://shopee.co.id/p/1');
});
