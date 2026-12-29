export interface ProductVariantAttributes {
  size?: string;
  color?: string;
  material?: string;
}

export interface ProductVariant {
  _id?: string;
  sku: string;
  attributes?: ProductVariantAttributes;
  price: number;
  compareAt?: number;
  stock: number;
  image?: string;
}

export interface Product {
  _id?: string;
  id?: string;
  slug?: string;
  name: string;
  category: string;
  price: number;
  compareAt?: number;
  rating?: number;
  reviews?: number;
  badge?: string;
  stock?: number;
  image?: string;
  imageUrl?: string;
  images?: string[];
  sku?: string;
  description?: string;
  variants?: ProductVariant[];
  createdAt?: string;
}

export interface SavedAddress {
  _id?: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault?: boolean;
}

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  role: string;
  phone?: string;
  permissions?: string[];
  addresses?: SavedAddress[];
  createdAt?: string;
}

export interface CartItem extends Product {
  qty: number;
  variantId?: string;
  variantSku?: string;
}

export interface OrderItem {
  productId?: string;
  name: string;
  image?: string;
  category?: string;
  price: number;
  quantity: number;
  variantId?: string;
  variantSku?: string;
}

export interface OrderStatusHistoryEntry {
  status: string;
  changedAt?: string;
  updatedBy?: string;
  note?: string;
}

export interface Order {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  notes?: string;
  paymentMethod: string;
  paymentStatus: string;
  paymentId?: string;
  items: OrderItem[];
  subtotal: number;
  delivery: number;
  couponCode?: string;
  discount?: number;
  walletPointsRedeemed?: number;
  walletDiscount?: number;
  total: number;
  status: string;
  statusHistory?: OrderStatusHistoryEntry[];
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
  allocatedWarehouse?: string;
  createdAt?: string;
}

export interface WalletTransaction {
  _id?: string;
  type: "earn" | "redeem" | "refund";
  points: number;
  orderId?: string;
  description?: string;
  createdAt?: string;
}

export interface WalletBalance {
  points: number;
  cashValue: number;
  currency?: string;
  transactions: WalletTransaction[];
}

export interface ShippingRate {
  id: string;
  provider: string;
  service: string;
  amount: number;
  currency: string;
  estimatedDays?: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  pages: number;
  limit: number;
}

export interface TaxInfo {
  totalGst?: number;
  taxAmount?: number;
  totalTax?: number;
  isInterstate?: boolean;
}

export interface ProductReview {
  _id?: string;
  productId?: string;
  productName?: string;
  userId?: string;
  userName?: string;
  rating: number;
  comment: string;
  createdAt?: string;
}

export interface ReturnRequestItem {
  productId?: string;
  productName?: string;
  name?: string;
  quantity: number;
  unitPrice?: number;
  reason?: string;
  customerComments?: string;
}

export interface ReturnRequest {
  _id?: string;
  id?: string;
  orderId?: string;
  type: "RETURN" | "EXCHANGE" | string;
  status: string;
  items?: ReturnRequestItem[];
  refundAmount?: number;
  createdAt?: string;
}

export interface Subscription {
  _id?: string;
  id?: string;
  userId?: string;
  productId?: string;
  productName?: string;
  variantSku?: string;
  unitPrice?: number;
  quantity: number;
  frequency: "DAILY" | "WEEKLY" | "BIWEEKLY" | "MONTHLY" | string;
  status: "ACTIVE" | "PAUSED" | "CANCELLED" | string;
  nextBillingDate?: string;
  createdAt?: string;
}

export interface Coupon {
  _id?: string;
  id?: string;
  code: string;
  description?: string;
  discountType: "percentage" | "fixed" | string;
  value: number;
  minOrderAmount?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usedCount?: number;
  active?: boolean;
  expiresAt?: string | null;
}

export interface Warehouse {
  _id?: string;
  id?: string;
  code: string;
  name: string;
  city: string;
  state: string;
  pincode: string;
  serviceableRegions?: string[];
  active?: boolean;
}

export interface AuditLogEntry {
  _id?: string;
  id?: string;
  adminEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  createdAt?: string;
}

export interface SupportMessage {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  message: string;
  status: "open" | "resolved" | string;
  createdAt?: string;
}

export interface NewsletterSubscriber {
  _id?: string;
  id?: string;
  email: string;
  active?: boolean;
  createdAt?: string;
}
