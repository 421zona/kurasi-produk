export type Product = {
  id: string
  title: string
  description: string
  image_url: string
  price: number
  affiliate_url: string
  category: string
}

export const dummyProducts: Product[] = [
  {
    id: '1',
    title: 'TWS Bluetooth Earphone Pro',
    description: 'Baterai tahan 24 jam, noise cancelling, cocok untuk olahraga harian.',
    image_url: 'https://picsum.photos/seed/earphone/400/400',
    price: 189000,
    affiliate_url: 'https://shopee.co.id',
    category: 'Elektronik',
  },
  {
    id: '2',
    title: 'Smartwatch Sport Waterproof',
    description: 'Layar AMOLED, sensor detak jantung, tahan air untuk berenang.',
    image_url: 'https://picsum.photos/seed/watch/400/400',
    price: 349000,
    affiliate_url: 'https://shopee.co.id',
    category: 'Elektronik',
  },
  {
    id: '3',
    title: 'Kaos Oversize Premium Cotton',
    description: 'Bahan cotton combed 30s, adem, jahitan rapi, unisex.',
    image_url: 'https://picsum.photos/seed/kaos/400/400',
    price: 89000,
    affiliate_url: 'https://shopee.co.id',
    category: 'Fashion',
  },
  {
    id: '4',
    title: 'Tumbler Stainless 500ml',
    description: 'Tahan panas & dingin 12 jam, anti bocor, mudah dibersihkan.',
    image_url: 'https://picsum.photos/seed/tumbler/400/400',
    price: 75000,
    affiliate_url: 'https://shopee.co.id',
    category: 'Rumah Tangga',
  },
  {
    id: '5',
    title: 'Lampu Meja LED Minimalis',
    description: '3 mode cahaya, sentuh untuk atur kecerahan, hemat listrik.',
    image_url: 'https://picsum.photos/seed/lampu/400/400',
    price: 125000,
    affiliate_url: 'https://shopee.co.id',
    category: 'Rumah Tangga',
  },
  {
    id: '6',
    title: 'Sepatu Running Ringan',
    description: 'Sole karet anti-slip, ringan, nyaman untuk lari jarak jauh.',
    image_url: 'https://picsum.photos/seed/sepatu/400/400',
    price: 259000,
    affiliate_url: 'https://shopee.co.id',
    category: 'Fashion',
  },
]