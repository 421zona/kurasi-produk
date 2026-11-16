'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '@/lib/supabase'
import type { User } from '@supabase/supabase-js'

type Product = {
  id: string
  title: string
  description: string | null
  image_url: string | null
  price: number | null
  affiliate_url: string
  category: string | null
  status: 'pending' | 'approved' | 'rejected'
  rejection_reason: string | null
  submitted_by: string | null
  created_at: string
}

type Tab = 'pending' | 'approved' | 'rejected'

export default function AdminPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [isAdmin, setIsAdmin] = useState(false)
  const [checking, setChecking] = useState(true)
  const [products, setProducts] = useState<Product[]>([])
  const [tab, setTab] = useState<Tab>('pending')
  const [rejectingId, setRejectingId] = useState<string | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [busy, setBusy] = useState(false)

  // Cek login + cek admin
  useEffect(() => {
    async function check() {
      const { data } = await supabase.auth.getUser()
      if (!data.user) {
        router.push('/login')
        return
      }
      setUser(data.user)

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_admin')
        .eq('id', data.user.id)
        .maybeSingle()

      if (!profile?.is_admin) {
        setIsAdmin(false)
        setChecking(false)
        return
      }
      setIsAdmin(true)
      await loadProducts()
      setChecking(false)
    }
    check()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function loadProducts() {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) {
      console.error('Load products:', error.message)
      return
    }
    setProducts((data ?? []) as Product[])
  }

  async function approve(id: string) {
    if (!user) return
    setBusy(true)
    await supabase
      .from('products')
      .update({
        status: 'approved',
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
        rejection_reason: null,
      })
      .eq('id', id)
    await loadProducts()
    setBusy(false)
  }

  async function reject(id: string) {
    if (!user || !rejectReason.trim()) return
    setBusy(true)
    await supabase
      .from('products')
      .update({
        status: 'rejected',
        rejection_reason: rejectReason.trim(),
        reviewed_by: user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id)
    setRejectingId(null)
    setRejectReason('')
    await loadProducts()
    setBusy(false)
  }

  const filtered = products.filter((p) => p.status === tab)

  if (checking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50">
        <p className="text-gray-500">Memeriksa akses...</p>
      </main>
    )
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4 text-center">
        <h1 className="text-2xl font-bold text-gray-900">Akses Ditolak</h1>
        <p className="mt-2 text-sm text-gray-500">
          Halaman ini hanya untuk admin.
        </p>
        <Link
          href="/"
          className="mt-4 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white hover:bg-orange-600"
        >
          Kembali ke Beranda
        </Link>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
          <Link href="/" className="text-lg font-bold text-gray-900">
            ← Beranda
          </Link>
          <span className="text-sm text-gray-500">{user?.email}</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="mb-1 text-2xl font-bold text-gray-900">Panel Admin</h1>
        <p className="mb-6 text-sm text-gray-500">
          Review submission pengunjung, approve untuk tayang, atau reject dengan alasan.
        </p>

        {/* Tabs */}
        <div className="mb-4 flex gap-2">
          {(['pending', 'approved', 'rejected'] as Tab[]).map((t) => {
            const count = products.filter((p) => p.status === t).length
            const label =
              t === 'pending' ? 'Menunggu' : t === 'approved' ? 'Tayang' : 'Ditolak'
            const active = tab === t
            return (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-orange-500 text-white'
                    : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
                }`}
              >
                {label} ({count})
              </button>
            )
          })}
        </div>

        {/* List */}
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
            <p className="text-gray-500">Tidak ada produk di tab ini.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="rounded-lg border border-gray-200 bg-white p-4"
              >
                <div className="flex gap-4">
                  {p.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={p.image_url}
                      alt={p.title}
                      className="h-24 w-24 flex-shrink-0 rounded-lg border border-gray-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-24 w-24 flex-shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs text-gray-400">
                      No Image
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold text-gray-900">{p.title}</h3>
                    {p.category && (
                      <p className="text-xs text-orange-600">{p.category}</p>
                    )}
                    {p.price != null && (
                      <p className="mt-1 text-sm font-bold text-gray-900">
                        Rp {p.price.toLocaleString('id-ID')}
                      </p>
                    )}
                    {p.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                        {p.description}
                      </p>
                    )}
                    <a
                      href={p.affiliate_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Cek Link Afiliasi ↗
                    </a>
                    {p.status === 'rejected' && p.rejection_reason && (
                      <p className="mt-1 text-xs text-red-600">
                        Alasan: {p.rejection_reason}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3">
                  {p.status !== 'approved' && (
                    <button
                      disabled={busy}
                      onClick={() => approve(p.id)}
                      className="rounded-lg bg-green-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-green-600 disabled:opacity-50"
                    >
                      ✓ Approve
                    </button>
                  )}
                  {p.status !== 'rejected' && (
                    <button
                      disabled={busy}
                      onClick={() => {
                        setRejectingId(p.id)
                        setRejectReason('')
                      }}
                      className="rounded-lg bg-red-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-red-600 disabled:opacity-50"
                    >
                      ✗ Reject
                    </button>
                  )}
                </div>

                {/* Reject form */}
                {rejectingId === p.id && (
                  <div className="mt-3 rounded-lg bg-red-50 p-3">
                    <label className="mb-1 block text-xs font-medium text-red-700">
                      Alasan penolakan
                    </label>
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Misal: Link afiliasi tidak valid"
                      className="w-full rounded-lg border border-red-200 px-3 py-2 text-sm focus:border-red-500 focus:outline-none"
                    />
                    <div className="mt-2 flex gap-2">
                      <button
                        disabled={busy || !rejectReason.trim()}
                        onClick={() => reject(p.id)}
                        className="rounded-lg bg-red-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-600 disabled:opacity-50"
                      >
                        Kirim Penolakan
                      </button>
                      <button
                        onClick={() => setRejectingId(null)}
                        className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 border border-gray-300 hover:bg-gray-50"
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  )
}