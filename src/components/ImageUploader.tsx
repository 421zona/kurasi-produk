'use client'

import { useEffect, useId, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  ALLOWED_PRODUCT_IMAGE_TYPES,
  MAX_PRODUCT_IMAGE_SIZE_BYTES,
  uploadProductImage,
} from '@/lib/storage'

type ImageUploaderProps = {
  onUploaded: (url: string) => void
  userId: string
  onUploadingChange?: (uploading: boolean) => void
}

export default function ImageUploader({
  onUploaded,
  userId,
  onUploadingChange,
}: ImageUploaderProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)

  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [namaFile, setNamaFile] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Hapus object URL lama supaya memori browser tidak menumpuk.
  useEffect(() => {
    if (!previewUrl) return

    return () => {
      URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function validasiAwal(file: File): string | null {
    if (file.size === 0) {
      return 'File gambar kosong. Silakan pilih gambar lain.'
    }

    if (file.size > MAX_PRODUCT_IMAGE_SIZE_BYTES) {
      return 'Ukuran gambar terlalu besar. Maksimal 5 MB.'
    }

    if (file.type && !ALLOWED_PRODUCT_IMAGE_TYPES.includes(file.type)) {
      return 'Format gambar tidak didukung. Gunakan JPG, PNG, WebP, GIF, AVIF, HEIC, atau HEIF.'
    }

    return null
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return

    // URL lama tidak boleh ikut terkirim saat user mengganti gambar.
    setPreviewUrl(null)
    setUploadedUrl(null)
    setError(null)
    setNamaFile(file.name)
    onUploaded('')

    const pesanValidasi = validasiAwal(file)
    if (pesanValidasi) {
      setError(pesanValidasi)
      if (inputRef.current) inputRef.current.value = ''
      return
    }

    setPreviewUrl(URL.createObjectURL(file))
    setUploading(true)
    onUploadingChange?.(true)

    try {
      const url = await uploadProductImage(file, userId)
      setUploadedUrl(url)
      onUploaded(url)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah gambar. Silakan coba lagi.')
    } finally {
      setUploading(false)
      onUploadingChange?.(false)
    }
  }

  function handleHapus() {
    setPreviewUrl(null)
    setNamaFile(null)
    setUploadedUrl(null)
    setError(null)
    onUploaded('')

    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div className="space-y-3" aria-busy={uploading}>
      <div>
        <span className="mb-1 block text-sm font-medium text-gray-700">
          Gambar Produk <span className="font-normal text-gray-400">(boleh kosong)</span>
        </span>

        {/*
          Tambahkan atribut capture="environment" pada <input> ini jika ingin
          membuka kamera belakang langsung di HP. Default-nya sengaja dibiarkan
          agar iPad/HP menampilkan pilihan galeri.
        */}
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
        />

        <label
          htmlFor={inputId}
          className={`inline-flex cursor-pointer items-center rounded-lg border border-orange-200 bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-700 transition hover:bg-orange-100 ${
            uploading ? 'pointer-events-none opacity-60' : ''
          }`}
        >
          {uploading ? 'Mengunggah...' : 'Pilih Gambar'}
        </label>
      </div>

      {namaFile && (
        <p className="truncate text-xs text-gray-500" title={namaFile}>
          {namaFile}
        </p>
      )}

      {previewUrl && (
        <div className="flex items-start gap-3">
          <div className="h-24 w-24 flex-shrink-0 overflow-hidden rounded-lg border border-gray-200 bg-gray-100">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt="Pratinjau gambar produk"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            {uploading && (
              <p className="text-sm text-orange-600">Sedang mengunggah gambar...</p>
            )}

            {!uploading && uploadedUrl && (
              <p className="text-sm font-medium text-green-700">Gambar siap dipakai.</p>
            )}

            {!uploading && (
              <button
                type="button"
                onClick={handleHapus}
                className="mt-2 rounded-lg border border-gray-300 px-3 py-1 text-xs font-medium text-gray-600 transition hover:bg-gray-50"
              >
                Hapus gambar
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  )
}
