import { api } from "@/lib/api-client";
import type { CheckoutResult, Order, PaymentRecord, Receipt, ShippingAddress } from "@/features/shared/types";

export function fetchOrders(scope: "buyer" | "seller", params: { page?: number; limit?: number; status?: string } = {}) {
  return api.getPage<Order>("/orders", { scope, page: params.page, limit: params.limit, status: params.status || undefined });
}

export function fetchOrder(id: string) {
  return api.get<Order>(`/orders/${id}`);
}

export function fetchReceipt(id: string) {
  return api.get<Receipt>(`/orders/${id}/receipt`);
}

export function cancelOrder(id: string) {
  return api.post<Order>(`/orders/${id}/cancel`, {});
}

export function shipOrder(id: string) {
  return api.post<Order>(`/orders/${id}/ship`, {});
}

export function deliverOrder(id: string) {
  return api.post<Order>(`/orders/${id}/deliver`, {});
}

export function requestRefund(id: string, reason?: string) {
  return api.post<Order>(`/orders/${id}/refund-request`, reason ? { reason } : {});
}

export function checkout(body: { listingId: string; shippingAddress: ShippingAddress }) {
  return api.post<CheckoutResult>("/payments/checkout", body);
}

export function fetchPaymentForOrder(orderId: string) {
  return api.get<PaymentRecord | null>(`/payments/order/${orderId}`);
}
