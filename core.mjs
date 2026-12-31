// Logika murni untuk clipper link produk. Tidak bergantung pada DOM, jadi bisa diuji dengan Node.
export const STORAGE_KEY = 'kurasi_produk_clips_v1';
export const STATUSES = ['Ide', 'Konten jadi', 'Sudah post'];
export const CATEGORIES = ['Rumah', 'Anak', 'Dapur', 'Fashion', 'Elektronik', 'Lainnya'];

export function normalizeUrl(raw) {
  const value = String(raw ?? '').trim();
  if (!value) throw new Error('Link tidak boleh kosong.');
  const scheme = value.match(/^([a-zA-Z][a-zA-Z\d+.-]*):/)?.[1]?.toLowerCase();
  if (scheme && scheme !== 'http' && scheme !== 'https') {
    throw new Error('Link harus http atau https.');
  }
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error('Link tidak valid.');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Link harus http atau https.');
  }
  if (!url.hostname || !url.hostname.includes('.')) {
    throw new Error('Alamat situs tidak valid.');
  }
  return url.toString();
}

export function platformFromUrl(url) {
  const host = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
  const rules = [
    ['shopee', 'Shopee'],
    ['shp.ee', 'Shopee'],
    ['tokopedia', 'Tokopedia'],
    ['tiktok', 'TikTok Shop'],
    ['lazada', 'Lazada'],
    ['blibli', 'Blibli'],
    ['bukalapak', 'Bukalapak'],
    ['shopify', 'Shopify'],
  ];
  for (const [needle, label] of rules) {
    if (host.includes(needle)) return label;
  }
  return host.split('.')[0] || host;
}

export function parsePrice(raw) {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const digits = text.replace(/\D/g, '');
  if (!digits) return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}

export function formatPrice(value) {
  if (value === null || value === undefined) return 'Harga belum diisi';
  return `Rp${new Intl.NumberFormat('id-ID').format(value)}`;
}

export function parseCommission(raw) {
  const text = String(raw ?? '').trim().replace(',', '.').replace('%', '');
  if (!text) return null;
  const value = Number(text);
  return Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;
}

function optionalUrl(raw) {
  try {
    return normalizeUrl(raw);
  } catch {
    return '';
  }
}

export function copyTarget(clip) {
  return clip?.affiliateUrl || clip?.url || '';
}

export function formatCheckedAt(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('id-ID', {day: 'numeric', month: 'short'}).format(date);
}

export function buildCaption(clip) {
  const title = String(clip?.title ?? 'Produk');
  const price = clip?.price === null || clip?.price === undefined
    ? 'harga belum diisi'
    : formatPrice(clip.price);
  return `Rekomendasi ${title} — ${price}\n${copyTarget(clip)}\n#RekomendasiProduk #Affiliate`;
}

function normalizedCategory(raw) {
  const value = String(raw ?? '').trim();
  return CATEGORIES.includes(value) ? value : 'Lainnya';
}

function normalizedStatus(value, used) {
  if (STATUSES.includes(value)) return value;
  return used === true ? 'Sudah post' : 'Ide';
}

function newId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function createClip({url, title, price, note, affiliateUrl, commission, category, status, imageUrl, createdAt} = {}) {
  const normalized = normalizeUrl(url);
  const host = new URL(normalized).hostname.replace(/^www\./, '');
  return {
    id: newId(),
    url: normalized,
    platform: platformFromUrl(normalized),
    title: String(title ?? '').trim().slice(0, 120) || host,
    price: parsePrice(price),
    note: String(note ?? '').trim().slice(0, 300),
    affiliateUrl: optionalUrl(affiliateUrl),
    commission: parseCommission(commission),
    category: normalizedCategory(category),
    status: normalizedStatus(status, false),
    imageUrl: optionalUrl(imageUrl),
    createdAt: typeof createdAt === 'string' && !Number.isNaN(Date.parse(createdAt))
      ? createdAt
      : new Date().toISOString(),
  };
}

export const MAX_IMPORT_BYTES = 1024 * 1024;

export function formatFileSize(bytes) {
  const value = Number(bytes);
  if (!Number.isFinite(value) || value <= 0) return '0 B';
  if (value >= MAX_IMPORT_BYTES) return `${(value / MAX_IMPORT_BYTES).toFixed(1).replace('.', ',')} MB`;
  if (value >= 1024) return `${Math.round(value / 1024)} KB`;
  return `${Math.round(value)} B`;
}

export function assertImportSize(bytes) {
  const size = Number(bytes);
  if (Number.isFinite(size) && size > MAX_IMPORT_BYTES) {
    throw new Error(
      `Berkas terlalu besar (${formatFileSize(size)}). Batas impor 1 MB. Pilih berkas JSON yang lebih kecil.`,
    );
  }
}

export function parseImportPayload(text, {byteSize} = {}) {
  const source = typeof text === 'string' ? text : '';
  const size = Number.isFinite(byteSize) ? byteSize : new TextEncoder().encode(source).length;
  assertImportSize(size);
  if (!source.trim()) {
    throw new Error('Berkas kosong. Pilih berkas JSON hasil Ekspor JSON.');
  }
  try {
    return JSON.parse(source);
  } catch {
    throw new Error('Berkas bukan JSON. Pilih berkas .json hasil Ekspor JSON.');
  }
}

export function sanitizeImportedClips(value) {
  const raw = Array.isArray(value) ? value : (Array.isArray(value?.clips) ? value.clips : []);
  const seen = new Set();
  const result = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    let url;
    try {
      url = normalizeUrl(item.url);
    } catch {
      continue;
    }
    if (seen.has(url)) continue;
    seen.add(url);
    result.push({
      id: typeof item.id === 'string' && item.id ? item.id.slice(0, 80) : newId(),
      url,
      platform: platformFromUrl(url),
      title: String(item.title ?? '').trim().slice(0, 120) || new URL(url).hostname,
      price: parsePrice(item.price),
      note: String(item.note ?? '').trim().slice(0, 300),
      affiliateUrl: optionalUrl(item.affiliateUrl),
      commission: parseCommission(item.commission),
      category: normalizedCategory(item.category),
      status: normalizedStatus(item.status, item.used),
      imageUrl: optionalUrl(item.imageUrl),
      createdAt: typeof item.createdAt === 'string' && !Number.isNaN(Date.parse(item.createdAt))
        ? item.createdAt
        : new Date().toISOString(),
    });
  }
  return result;
}

export function filterClips(clips, {query = '', platform = '', category = ''} = {}) {
  const needle = String(query).trim().toLowerCase();
  return clips
    .filter((clip) => !platform || clip.platform === platform)
    .filter((clip) => !category || clip.category === category)
    .filter((clip) => {
      if (!needle) return true;
      return [clip.title, clip.url, clip.note, clip.platform, clip.category]
        .some((field) => String(field ?? '').toLowerCase().includes(needle));
    })
    .slice()
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
}
