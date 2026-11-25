import ProductCard from '@/components/ProductCard'
import { supabase } from '@/lib/supabase'
import AuthButton from '@/components/AuthButton'
import Link from 'next/link'
import type { Product } from '@/lib/products'

export const instant = false

const FALLBACK_IMAGE_URL = 'https://picsum.photos/seed/no-image/400/400'

type ProductRow = {
  id: string
  title: string
  description: string | null
  image_url: string | null
  price: number | null
  affiliate_url: string
  category: string | null
}

async function getProducts(): Promise<Product[]> {
  const { data, error } = await supabase
    .from('products')
    .select('id, title, description, image_url, price, affiliate_url, category')
    .eq('status', 'approved')
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Gagal ambil produk:', error.message)
    return []
  }

  return ((data ?? []) as ProductRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    image_url: row.image_url ?? FALLBACK_IMAGE_URL,
    price: row.price ?? 0,
    affiliate_url: row.affiliate_url,
    category: row.category ?? '',
  }))
}

export default async function Home() {
  const products = await getProducts()

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Kurasi Produk</h1>
            <p className="text-sm text-gray-500">
              Rekomendasi produk pilihan dari Shopee
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/submit"
              className="rounded-lg bg-orange-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-orange-600"
            >
              + Submit Produk
            </Link>
            <AuthButton />
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-8">
        {products.length === 0 ? (
          <div className="rounded-lg border border-dashed border-gray-300 bg-white p-12 text-center">
            <p className="text-gray-500">Belum ada produk yang tayang.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </main>
  )
}