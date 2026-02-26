export type Venue = {
  id: string
  name: string
  pin?: string
  isActive: boolean
  role?: 'venue' | 'bakery'
}

export type Product = {
  id: string
  name: string
  description?: string
  category: string
  unit: string
  isDessert: boolean
  isActive: boolean
  venues: string[]
  sortOrder: number
}

export type OrderItem = {
  productId: string
  name: string
  qty: number
  notes?: string
}

export type Order = {
  id: string
  venueId: string
  venueName: string
  deliveryDate: string
  status: 'draft' | 'submitted'
  items: OrderItem[]
  dessertCount: number
  dessertCost: number
  createdAt: number
  submittedAt?: number
}
