import type { Product } from '@/lib/products'

export default function ProductCard({ product }: { product: Product }) {
  return (
    <a
      href={product.affiliate_url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm transition hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-gray-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={product.image_url}
          alt={product.title}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
      </div>
      <div className="flex flex-1 flex-col p-4">
        <span className="mb-1 text-xs font-semibold text-orange-600">
          {product.category}
        </span>
        <h3 className="line-clamp-2 font-semibold text-gray-900">
          {product.title}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm text-gray-500">
          {product.description}
        </p>
        <div className="mt-auto pt-3">
          <p className="text-lg font-bold text-gray-900">
            Rp {product.price.toLocaleString('id-ID')}
          </p>
          <span className="mt-2 block rounded-lg bg-orange-500 py-2 text-center text-sm font-semibold text-white transition group-hover:bg-orange-600">
            Beli di Shopee
          </span>
        </div>
      </div>
    </a>
  )
}