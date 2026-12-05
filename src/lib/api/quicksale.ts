import api from './client'

export interface ShortcutProduct {
  id: string
  name: string
  price: number // kobo
  image_url: string | null
  type: string
  track_inventory: boolean
  stock_quantity: number
  times_sold: number
}

export interface ShortcutItem {
  product_id: string | null
  product_name: string
  unit_price: number // kobo, today's price
  quantity: number
}

export interface ShortcutCustomer {
  id: string
  first_name: string
  last_name: string
  phone_number: string | null
  last_sale_at: string
  last_items: ShortcutItem[]
}

export async function getSellShortcuts() {
  const res = await api.get<{ data: { products: ShortcutProduct[]; customers: ShortcutCustomer[] } }>('/sales/shortcuts')
  return res.data.data ?? { products: [], customers: [] }
}
