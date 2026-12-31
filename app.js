import {
  STORAGE_KEY,
  STATUSES,
  buildCaption,
  createClip,
  copyTarget,
  filterClips,
  formatPrice,
  formatCheckedAt,
  normalizeUrl,
  platformFromUrl,
  sanitizeImportedClips,
  assertImportSize,
  parseImportPayload,
} from './core.mjs';

const $ = (selector) => document.querySelector(selector);
const form = $('#clip-form');
const urlInput = $('#product-url');
const titleInput = $('#product-title');
const priceInput = $('#product-price');
const noteInput = $('#product-note');
const affiliateInput = $('#affiliate-url');
const commissionInput = $('#commission');
const categoryInput = $('#product-category');
const imageInput = $('#image-url');
const searchInput = $('#search');
const platformSelect = $('#platform-filter');
const categoryFilter = $('#category-filter');
const list = $('#clip-list');
const emptyState = $('#empty-state');
const counter = $('#counter');
const status = $('#status');
const fileInput = $('#import-file');

const state = {clips: [], query: '', platform: '', category: ''};

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    state.clips = raw ? sanitizeImportedClips(JSON.parse(raw)) : [];
  } catch {
    state.clips = [];
    flash('Data lama tidak bisa dibaca; mulai dari kosong.');
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.clips));
  } catch {
    flash('Gagal menyimpan di browser (penyimpanan penuh?).');
  }
}

let undoTimer = null;

function clearUndo() {
  if (undoTimer) clearTimeout(undoTimer);
  undoTimer = null;
  status.replaceChildren();
}

function flash(message) {
  clearUndo();
  clearTimeout(flash.timer);
  status.textContent = message;
  flash.timer = setTimeout(() => { status.textContent = ''; }, 4000);
}

function showUndo(clip, index) {
  clearTimeout(flash.timer);
  clearUndo();
  status.append(
    document.createTextNode('Clip dihapus.'),
    button('Urungkan', 'btn btn--small', () => {
      state.clips.splice(index, 0, clip);
      save();
      render();
      flash('Clip dikembalikan.');
    }),
  );
  undoTimer = setTimeout(clearUndo, 5000);
}

function button(label, className, onClick) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.textContent = label;
  el.addEventListener('click', onClick);
  return el;
}

function renderClip(clip) {
  const card = document.createElement('article');
  card.className = 'clip' + (clip.status === 'Sudah post' ? ' clip--done' : '');

  const top = document.createElement('div');
  top.className = 'clip__top';
  const badge = document.createElement('span');
  badge.className = 'badge';
  badge.textContent = clip.platform;
  const statusBadge = document.createElement('span');
  statusBadge.className = 'status-badge';
  statusBadge.textContent = clip.status;
  top.append(badge, statusBadge);
  card.append(top);

  if (clip.imageUrl) {
    const thumb = document.createElement('img');
    thumb.className = 'clip__thumb';
    thumb.src = clip.imageUrl;
    thumb.alt = '';
    thumb.loading = 'lazy';
    thumb.addEventListener('error', () => thumb.remove(), {once: true});
    card.append(thumb);
  }

  const title = document.createElement('h3');
  title.className = 'clip__title';
  title.textContent = clip.title;
  card.append(title);

  const metaText = [`${formatPrice(clip.price)}${clip.price === null ? '' : ` · dicek ${formatCheckedAt(clip.createdAt)}`} · ${new URL(clip.url).hostname}`];
  metaText.push(`kategori ${clip.category || 'Lainnya'}`);
  if (clip.commission !== null && clip.commission !== undefined) metaText.push(`komisi ${clip.commission}%`);
  if (clip.affiliateUrl) metaText.push('afiliasi aktif');
  const meta = document.createElement('p');
  meta.className = 'clip__meta';
  meta.textContent = metaText.join(' · ');
  card.append(meta);

  if (clip.note) {
    const note = document.createElement('p');
    note.className = 'clip__note';
    note.textContent = clip.note;
    card.append(note);
  }

  const link = document.createElement('a');
  link.className = 'clip__link';
  link.href = clip.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'Buka link ↗';
  card.append(link);

  const actions = document.createElement('div');
  actions.className = 'clip__actions';
  actions.append(
    button('Salin', 'btn btn--small', async () => {
      try {
        await navigator.clipboard.writeText(copyTarget(clip));
        flash(clip.affiliateUrl ? 'Link afiliasi disalin.' : 'Link disalin.');
      } catch {
        flash('Gagal menyalin; salin manual dari link.');
      }
    }),
    button(`→ ${STATUSES[(STATUSES.indexOf(clip.status) + 1) % STATUSES.length]}`, 'btn btn--small', () => {
      clip.status = STATUSES[(STATUSES.indexOf(clip.status) + 1) % STATUSES.length];
      save();
      render();
      flash(`Status: ${clip.status}`);
    }),
    button('Hapus', 'btn btn--small btn--danger', () => {
      const index = state.clips.findIndex((item) => item.id === clip.id);
      if (index < 0) return;
      const [removed] = state.clips.splice(index, 1);
      save();
      render();
      showUndo(removed, index);
    }),
  );
  card.append(actions);
  return card;
}

function render() {
  const shown = filterClips(state.clips, state);
  list.replaceChildren(...shown.map(renderClip));
  emptyState.hidden = shown.length > 0;
  counter.textContent = `${shown.length} dari ${state.clips.length} clip`;

  const platforms = [...new Set(state.clips.map((clip) => clip.platform))].sort();
  const previous = platformSelect.value;
  platformSelect.replaceChildren(
    new Option('Semua platform', ''),
    ...platforms.map((name) => new Option(name, name)),
  );
  platformSelect.value = platforms.includes(previous) ? previous : '';
  state.platform = platformSelect.value;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  try {
    const clip = createClip({
      url: urlInput.value,
      title: titleInput.value,
      price: priceInput.value,
      note: noteInput.value,
      affiliateUrl: affiliateInput.value,
      commission: commissionInput.value,
      category: categoryInput.value,
      imageUrl: imageInput.value,
    });
    state.clips.push(clip);
    save();
    form.reset();
    render();
    const total = state.clips.length;
    flash(total > 0 && total % 20 === 0
      ? `Sudah ${total} clip. Yuk Ekspor JSON biar aman.`
      : `Clip tersimpan: ${clip.platform}`);
  } catch (error) {
    flash(error.message);
  }
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value;
  render();
});

platformSelect.addEventListener('change', () => {
  state.platform = platformSelect.value;
  render();
});

categoryFilter.addEventListener('change', () => {
  state.category = categoryFilter.value;
  render();
});

$('#copy-all').addEventListener('click', async () => {
  const links = filterClips(state.clips, state).map(copyTarget).join('\n');
  if (!links) return flash('Belum ada link untuk disalin.');
  try {
    await navigator.clipboard.writeText(links);
    flash(`${state.clips.length} link disalin.`);
  } catch {
    flash('Gagal menyalin.');
  }
});

$('#copy-caption').addEventListener('click', async () => {
  const clip = filterClips(state.clips, state)[0];
  if (!clip) return flash('Belum ada caption untuk disalin.');
  try {
    await navigator.clipboard.writeText(buildCaption(clip));
    flash('Caption disalin.');
  } catch {
    flash('Gagal menyalin caption.');
  }
});

$('#export').addEventListener('click', () => {
  const payload = JSON.stringify({version: 1, exportedAt: new Date().toISOString(), clips: state.clips}, null, 2);
  const url = URL.createObjectURL(new Blob([payload], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = `kurasi-produk-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  flash('Data diekspor.');
});

$('#import').addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  try {
    assertImportSize(file.size);
    const imported = sanitizeImportedClips(parseImportPayload(await file.text(), {byteSize: file.size}));
    const known = new Set(state.clips.map((clip) => normalizeUrl(clip.url)));
    let added = 0;
    for (const clip of imported) {
      if (known.has(clip.url)) continue;
      known.add(clip.url);
      state.clips.push(clip);
      added += 1;
    }
    save();
    render();
    flash(`${added} clip baru diimpor.`);
  } catch (error) {
    flash(error?.message || 'File bukan JSON clip yang valid.');
  }
  fileInput.value = '';
});

$('#reset').addEventListener('click', () => {
  if (!confirm('Hapus semua clip di browser ini? Ekspor dulu kalau mau menyimpan cadangan.')) return;
  state.clips = [];
  save();
  render();
  flash('Semua clip dihapus.');
});

load();
render();

// Dipakai oleh smoke test untuk memastikan modul termuat tanpa error.
window.__kurasiReady = true;
window.__kurasiHelpers = {platformFromUrl, copyTarget, buildCaption};
