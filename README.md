# Kurasi Produk

Web app minimalis untuk **clipping link produk marketplace**. Tempel link, beri judul/harga/catatan opsional, lalu simpan di browser. Tidak ada akun, tidak ada server, tidak ada biaya.

## Cara pakai

Jalankan dari folder ini:

```bash
python3 -m http.server 3000
```

Lalu buka `http://localhost:3000`.

Atau tinggal upload seluruh isi folder ini ke GitHub Pages / hosting statis apa pun. Tidak perlu build, tidak perlu `npm install`.

## Yang bisa dilakukan

- Menyimpan link dari Shopee (termasuk `shp.ee` dan `s.shopee.*`), Tokopedia, TikTok Shop, Lazada, Blibli, Bukalapak, atau situs lain — platform dideteksi otomatis.
- Menyimpan **link afiliasi dan komisi** secara opsional. Kalau link afiliasi diisi, tombol Salin dan Salin semua link memakai link itu, bukan link produk.
- Mencari berdasarkan judul, link, platform, atau kategori, lalu memfilter per platform dan kategori.
- Menyimpan kategori cepat (Rumah / Anak / Dapur / Fashion / Elektronik / Lainnya).
- Status berjalan: **Ide → Konten jadi → Sudah post**, cukup satu tombol.
- **Salin caption** otomatis: `Rekomendasi {judul} — {harga}` + link afiliasi + hashtag.
- **URL gambar produk** opsional; thumbnail muncul di kartu kalau diisi. Tetap manual, tidak diambil otomatis dari marketplace.
- Pengingat lembut untuk **ekspor JSON** setiap kelipatan 20 clip, supaya cadangan tidak terlupa.
- Harga menampilkan tanggal saat clip dibuat (“dicek 2 Des”), jadi kelihatan kalau sudah lama.
- Menyalin satu link atau semua link, menghapus clip. **Hapus bisa diurungkan** selama 5 detik.
- **Ekspor / impor JSON** untuk cadangan atau pindah perangkat.

## Batasan yang disengaja

- **Tidak mengambil judul/harga otomatis dari marketplace.** Situs marketplace memblokir akses lintas domain dari browser; mengisi manual justru lebih cepat dan andal.
- Data disimpan di `localStorage` browser perangkat ini. Hapus data browser = hapus clip, jadi ekspor JSON secara berkala.
- Tidak ada sinkronisasi antarperangkat dan tidak ada login — itu yang membuatnya ringan.

## Struktur

```text
index.html      UI
style.css       gaya visual
core.mjs        logika murni (validasi URL, platform, harga, filter) — diuji dengan Node
app.js          interaksi browser & localStorage
tests/          unit test untuk core.mjs
```

## Uji

```bash
node --test tests/*.test.mjs
node --check app.js && node --check core.mjs
```

## Alamat live

https://kurasi-produk.pages.dev

Di-host di Cloudflare Pages (Direct Upload), tetap satu folder statis tanpa build.
Setiap perubahan: upload 4 berkas (`index.html`, `app.js`, `core.mjs`, `style.css`) ke
`/pages/assets/upload` lalu buat deployment dengan manifest. GitHub Pages belum aktif
untuk repo ini, jadi push ke GitHub tidak otomatis mengubah situs.
