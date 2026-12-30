export type Role = "admin" | "user" | "seller";
export type SellerStatus = "none" | "pending" | "approved" | "rejected";
export type ListingCondition = "new" | "like-new" | "used" | "refurbished";
export type ListingStatus = "pending" | "active" | "rejected" | "sold";
export type OrderStatus = "pending" | "confirmed" | "shipped" | "delivered" | "cancelled" | "refunded";
export type PaymentStatusValue = "unpaid" | "paid" | "failed" | "refunded";
export type PaymentRecordStatus = "pending" | "paid" | "failed" | "refunded";

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
  image?: string;
  isActive: boolean;
  listingCount?: number;
  createdAt: string;
  updatedAt: string;
}

/** Safe listing fields returned by GET /users/wishlist (no seller/description). */
export interface WishlistItem {
  id: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  image: string | null;
  category: string;
  status: string;
  available: boolean;
}

export interface SellerSummary {
  _id: string;
  name: string;
  email?: string;
  profileImage?: string;
  businessName?: string;
}

export interface Listing {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string | Category;
  condition: ListingCondition;
  location: string;
  sellerId: string | SellerSummary;
  status: ListingStatus;
  isFeatured: boolean;
  views: number;
  createdAt: string;
  updatedAt: string;
}

export function listingCategory(listing: Listing): Category | null {
  return typeof listing.categoryId === "object" ? listing.categoryId : null;
}

export function listingCategoryName(listing: Listing): string {
  return listingCategory(listing)?.name ?? "General";
}

export function listingCategoryId(listing: Listing): string {
  return typeof listing.categoryId === "string" ? listing.categoryId : listing.categoryId._id;
}

export function listingSeller(listing: Listing): SellerSummary | null {
  return typeof listing.sellerId === "object" ? listing.sellerId : null;
}

export function listingSellerId(listing: Listing): string {
  return typeof listing.sellerId === "string" ? listing.sellerId : listing.sellerId._id;
}

export interface UserProfile {
  _id: string;
  name: string;
  email: string;
  profileImage?: string;
  image?: string;
  phone?: string;
  address?: string;
  role: Role;
  sellerStatus: SellerStatus;
  businessName?: string;
  businessDescription?: string;
  isBanned: boolean;
  wishlist: Array<string | Listing>;
  createdAt: string;
  updatedAt: string;
}

export interface ShippingAddress {
  name: string;
  phone: string;
  address: string;
  city?: string;
  notes?: string;
  [key: string]: unknown;
}

export interface ListingSnapshot {
  listingId: string;
  title: string;
  price: number;
  image: string | null;
  condition: string;
  location: string;
  categoryId: string;
}

export interface Order {
  _id: string;
  /** Populated with email on seller/admin order lists; a bare id elsewhere. */
  buyerId: string | SellerSummary;
  sellerId: string;
  listingId: string;
  listingSnapshot: ListingSnapshot;
  amount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatusValue;
  shippingAddress: string | ShippingAddress;
  refundRequested: boolean;
  refundReason?: string;
  statusHistory: Array<{ status: OrderStatus; changedAt: string; note?: string }>;
  createdAt: string;
  updatedAt: string;
}

/** Admin order detail: buyer/seller populated by the API, plus the payment record. */
export interface AdminOrderDetail extends Omit<Order, "buyerId" | "sellerId"> {
  buyerId: SellerSummary | string;
  sellerId: SellerSummary | string;
  payment?: PaymentRecord | null;
}

/** Admin user detail: profile plus orders where the user is buyer / seller. */
export interface AdminUserDetail {
  user: UserProfile;
  purchases: Order[];
  sales: Order[];
}

export interface PaymentRecord {
  _id: string;
  orderId: string;
  transactionId: string;
  stripeSessionId: string;
  stripePaymentIntentId?: string;
  amount: number;
  method: string;
  status: PaymentRecordStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Receipt {
  orderId: string;
  buyerId: string;
  sellerId: string;
  listing: ListingSnapshot;
  amount: number;
  status: OrderStatus;
  paymentStatus: PaymentStatusValue;
  shippingAddress: string | ShippingAddress;
  refundRequested: boolean;
  createdAt: string;
  transactionId: string | null;
  paymentMethod: string | null;
}

export interface ReviewerSummary {
  _id: string;
  name: string;
  email?: string;
  profileImage?: string;
}

export interface Review {
  _id: string;
  orderId: string;
  reviewerId: string | ReviewerSummary;
  sellerId: string | SellerSummary;
  listingId: string | { _id: string; title: string };
  rating: number;
  comment?: string;
  createdAt: string;
  updatedAt: string;
}

export function reviewReviewer(review: Review): ReviewerSummary | null {
  return typeof review.reviewerId === "object" ? review.reviewerId : null;
}

export function reviewSeller(review: Review): SellerSummary | null {
  return typeof review.sellerId === "object" ? review.sellerId : null;
}

export interface NotificationItem {
  _id: string;
  userId: string;
  type: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SellerApplication {
  _id: string;
  userId: string;
  businessName: string;
  businessDescription?: string;
  /** Server only exposes whether a document exists; viewing uses a signed URL. */
  hasNidDocument?: boolean;
  status: "pending" | "approved" | "rejected";
  source?: "register" | "apply";
  reviewedBy?: string;
  reviewedAt?: string;
  /** Soft-deleted applications are excluded from lists server-side. */
  deletedAt?: string;
  deletedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CheckoutResult {
  checkoutUrl: string;
  orderId: string;
  sessionId: string;
  expiresAt: string;
  amount: number;
}

export interface SafeListing {
  id: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  category: string;
}

export interface AssistantReply {
  reply: string;
  listingIds: string[];
  listings: SafeListing[];
}

// --- Analytics (exact shapes from server analytics.service.ts) ---

export interface MonthlyPoint {
  month: string;
  count?: number;
  revenue?: number;
}

export interface BuyerAnalytics {
  totalSpent: number;
  ordersByStatus: Array<{ status: string; count: number }>;
  monthlyOrders: MonthlyPoint[];
  reviewsGiven: number;
  wishlistCount: number;
}

export interface SellerAnalytics {
  listingsByStatus: Array<{ status: string; count: number }>;
  totalViews: number;
  totalRevenue: number;
  totalSales: number;
  ordersByStatus: Array<{ status: string; count: number }>;
  monthlyRevenue: MonthlyPoint[];
  topListings: Array<{ _id: string; title: string; price: number; views: number; status: string }>;
  averageRating: number;
  popularCategories: Array<{ category: string; count: number }>;
}

export interface AdminAnalytics {
  totalUsers: number;
  usersByRole: Array<{ role: string; count: number }>;
  listingsByStatus: Array<{ status: string; count: number }>;
  ordersByStatus: Array<{ status: string; count: number }>;
  totalRevenue: number;
  monthlyRevenue: MonthlyPoint[];
  monthlyOrders: MonthlyPoint[];
  monthlyListings: MonthlyPoint[];
  applicationsByStatus: Array<{ status: string; count: number }>;
  approvalTrend: MonthlyPoint[];
  popularCategories: Array<{
    categoryId?: string | null;
    category: string | null;
    listings: number;
    views: number;
    ordersByStatus: Array<{ status: string; count: number }>;
  }>;
  paymentsByStatus: Array<{ status: string; count: number; amount: number }>;
}
