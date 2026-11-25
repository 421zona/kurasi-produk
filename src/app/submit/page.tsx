'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import ImageUploader from '@/components/ImageUploader'
import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

type MyProduct = {
  id: string
  title: string
  status: string
  rejection_reason: string | null
  created_at: string
}

export default function SubmitPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [checking, setChecking] = useState(true)
  const [myProducts, setMyProducts] = useState<MyProduct[]>([])

  // form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [imageUrl, setImageUrl] = useState('')
  // Naikkan key ini setelah submit sukses supaya preview ImageUploader ikut bersih.
  const [uploaderKey, setUploaderKey] = useState(0)
  const [price, setPrice] = useState('')
  const [affiliateUrl, setAffiliateUrl] = useState('')
  const [category, setCategory] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user)
      setChecking(false)
      if (!data.user) router.push('/login')
    })
  }, [router])

  async function loadMyProducts() {
    if (!user) return
    const { data } = await supabase
      .from('products')
      .select('id, title, status, rejection_reason, created_at')
      .eq('submitted_by', user.id)
      .order('created_at', { ascending: false })
    setMyProducts((data ?? []) as MyProduct[])
  }

  useEffect(() => {
    loadMyProducts()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!user || uploadingImage) return
    setSubmitting(true)
    setError(null)
    setMessage(null)

    const { error } = await supabase.from('products').insert({
      title,
      description: description || null,
      image_url: imageUrl || null,
      price: price ? Number(price) : null,
      affiliate_url: affiliateUrl,
      category: category || null,
      status: 'pending',
      submitted_by: user.id,
    })

    setSubmitting(false)

    if (error) {
      setError(error.message)
      return
    }

    setMessage('Produk berhasil dikirim! Menunggu review admin.')
    setTitle('')
    setDescription('')
    setImageUrl('')
    setUploaderKey((key) => key + 1)
    setPrice('')
    setAffiliateUrl('')
    setCategory('')
    loadMyProducts()
  }

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Memeriksa sesi...</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-bold text-gray-900">
            ← Kembali ke Beranda
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="mb-2 text-2xl font-bold text-gray-900">Submit Produk</h1>
        <p className="mb-6 text-sm text-gray-500">
          Kirim rekomendasi produk Shopee. Admin akan review sebelum tayang.
        </p>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
        >
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Nama Produk *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-orange-500 focus:outline-none"
              placeholder="Contoh: TWS Bluetooth Earphone"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Link Afiliasi Shopee *
            </label>
            <input
              type="url"
              required
              value={affiliateUrl}
              onChange={(e) => setAffiliateUrl(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-orange-500 focus:outline-none"
              placeholder="https://shopee.co.id/..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Harga (Rp)
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-orange-500 focus:outline-none"
                placeholder="189000"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Kategori
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-orange-500 focus:outline-none"
                placeholder="Elektronik"
              />
            </div>
          </div>

          <div>
            {user ? (
              <ImageUploader
                key={uploaderKey}
                userId={user.id}
                onUploaded={(url) => setImageUrl(url)}
                onUploadingChange={setUploadingImage}
              />
            ) : (
              <p className="text-sm text-gray-500">Memuat data user...</p>
            )}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Deskripsi
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-gray-900 focus:border-orange-500 focus:outline-none"
              placeholder="Ceritakan keunggulan produk..."
            />
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}
          {message && (
            <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || uploadingImage}
            className="w-full rounded-lg bg-orange-500 py-2 font-semibold text-white transition hover:bg-orange-600 disabled:opacity-50"
          >
            {uploadingImage
              ? 'Tunggu gambar selesai diunggah...'
              : submitting
                ? 'Mengirim...'
                : 'Kirim untuk Review'}
          </button>
        </form>

        <div className="mt-8">
          <h2 className="mb-3 text-lg font-bold text-gray-900">
            Submission Saya
          </h2>
          {myProducts.length === 0 ? (
            <p className="text-sm text-gray-500">Belum ada submission.</p>
          ) : (
            <div className="space-y-2">
              {myProducts.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-gray-200 bg-white p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-gray-900">{p.title}</span>
                    <span
                      className={`rounded px-2 py-0.5 text-xs font-semibold ${
                        p.status === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : p.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  {p.status === 'rejected' && p.rejection_reason && (
                    <p className="mt-1 text-xs text-red-600">
                      Alasan: {p.rejection_reason}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}