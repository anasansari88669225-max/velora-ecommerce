export const SHIPPING_CENTS = 999 // flat $9.99
export const FREE_SHIPPING_THRESHOLD_CENTS = 15000 // free over $150.00

export const ORDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const GENDERS = ['MEN', 'WOMEN', 'UNISEX'] as const
export type Gender = (typeof GENDERS)[number]

export const PRODUCT_STATUSES = ['ACTIVE', 'DRAFT', 'ARCHIVED'] as const

export const ALL_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'One Size']

export const MAX_QTY_PER_ITEM = 10

export const MAX_CHAT_HISTORY = 10 // messages of history sent to the chatbot
