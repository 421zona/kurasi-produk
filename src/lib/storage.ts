import { supabase } from '@/lib/supabase'

export const PRODUCT_IMAGE_BUCKET = 'product-images'

export const MAX_PRODUCT_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB, sama dengan batas bucket

export const ALLOWED_PRODUCT_IMAGE_TYPES: readonly string[] = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/heic',
  'image/heif',
]

type StorageFailure = {
  message: string
}

function validasiFile(file: File): void {
  if (!file || file.size === 0) {
    throw new Error('File gambar kosong. Silakan pilih gambar lain.')
  }

  if (file.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
    throw new Error('Ukuran gambar terlalu besar. Maksimal 5 MB.')
  }

  // file.type bisa kosong di sebagian browser untuk HEIC.
  // Jika kosong, biarkan Supabase yang memeriksa MIME type.
  if (file.type && !ALLOWED_PRODUCT_IMAGE_TYPES.includes(file.type)) {
    throw new Error(
      'Format gambar tidak didukung. Gunakan JPG, PNG, WebP, GIF, AVIF, HEIC, atau HEIF.',
    )
  }
}

function validasiUserId(userId: string): void {
  if (!userId || userId.trim() === '') {
    throw new Error('Data user tidak ditemukan. Silakan login lagi.')
  }

  if (/[\\/]/.test(userId)) {
    throw new Error('Data user tidak valid. Silakan login lagi.')
  }
}

function bersihkanNamaFile(nama: string): string {
  // Ambil nama file saja, jangan ikut sertakan path dari perangkat.
  const namaDasar = nama.split(/[\\/]/).pop() ?? 'gambar'

  const hasil = namaDasar
    .normalize('NFKD')
    .replace(/[^\w.\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^\.+|\.+$/g, '')
    .replace(/^-+|-+$/g, '')
    .toLowerCase()

  return hasil || 'gambar'
}

function pesanErrorRamah(error: StorageFailure): string {
  const pesan = error.message.toLowerCase()

  if (
    pesan.includes('row-level security') ||
    pesan.includes('violates policy') ||
    pesan.includes('jwt') ||
    pesan.includes('unauthorized')
  ) {
    return 'Upload ditolak. Pastikan kamu sudah login, lalu coba lagi.'
  }

  if (
    pesan.includes('maximum') ||
    pesan.includes('too large') ||
    pesan.includes('payload too large') ||
    pesan.includes('file size')
  ) {
    return 'Ukuran gambar melebihi batas 5 MB. Silakan pilih gambar yang lebih kecil.'
  }

  if (
    pesan.includes('already exists') ||
    pesan.includes('duplicate') ||
    pesan.includes('resourcealreadyexists')
  ) {
    return 'Gambar dengan nama sama sudah ada. Silakan coba lagi.'
  }

  if (
    pesan.includes('mime') ||
    pesan.includes('content type') ||
    pesan.includes('content-type') ||
    pesan.includes('unsupported')
  ) {
    return 'Format gambar tidak diterima Supabase. Gunakan JPG, PNG, WebP, GIF, AVIF, HEIC, atau HEIF.'
  }

  return `Gagal mengunggah gambar: ${error.message}`
}

/**
 * Upload satu gambar produk ke bucket public `product-images`.
 *
 * Path yang dibuat: {userId}/{timestamp}-{filename}
 * Contoh: 3f2a.../1764020000000-foto-produk.jpg
 *
 * Mengembalikan URL publik permanen untuk disimpan ke products.image_url.
 */
export async function uploadProductImage(file: File, userId: string): Promise<string> {
  validasiFile(file)
  validasiUserId(userId)

  const idUser = userId.trim()
  const path = `${idUser}/${Date.now()}-${bersihkanNamaFile(file.name)}`

  const { error } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    ...(file.type ? { contentType: file.type } : {}),
  })

  if (error) {
    throw new Error(pesanErrorRamah(error))
  }

  // getPublicUrl hanya menyusun URL; tidak melakukan request jaringan.
  const { data } = supabase.storage.from(PRODUCT_IMAGE_BUCKET).getPublicUrl(path)

  if (!data.publicUrl) {
    throw new Error('Gagal membuat URL gambar. Silakan coba lagi.')
  }

  return data.publicUrl
}
