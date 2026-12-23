import type { Receipt } from "@/features/shared/types";
import { formatBDT, formatDate } from "@/lib/format";

function addressText(receipt: Receipt): string {
  const a = receipt.shippingAddress;
  if (typeof a === "string") return a;
  return [a.name, a.phone, a.address, a.city, a.notes].filter(Boolean).join(", ");
}

/** Generates a PDF receipt from GET /orders/:id/receipt data (client-only). */
export async function downloadReceiptPdf(receipt: Receipt) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF();
  const left = 16;
  let y = 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("Bechedaw.com — Receipt", left, y);
  y += 8;
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text(`Order: ${receipt.orderId}`, left, (y += 10));
  doc.text(`Date: ${formatDate(receipt.createdAt)}`, left, (y += 7));
  doc.text(`Item: ${receipt.listing.title}`, left, (y += 7));
  doc.text(`Condition: ${receipt.listing.condition}`, left, (y += 7));
  doc.text(`Location: ${receipt.listing.location}`, left, (y += 7));
  doc.text(`Amount: ${formatBDT(receipt.amount)}`, left, (y += 7));
  doc.text(`Payment status: ${receipt.paymentStatus}`, left, (y += 7));
  doc.text(`Order status: ${receipt.status}`, left, (y += 7));
  if (receipt.transactionId) doc.text(`Transaction: ${receipt.transactionId}`, left, (y += 7));
  if (receipt.paymentMethod) doc.text(`Method: ${receipt.paymentMethod}`, left, (y += 7));
  y += 10;
  doc.setFont("helvetica", "bold");
  doc.text("Shipping address", left, y);
  doc.setFont("helvetica", "normal");
  const lines = doc.splitTextToSize(addressText(receipt), 170);
  doc.text(lines, left, (y += 7));
  doc.save(`bechedaw-receipt-${receipt.orderId.slice(-6)}.pdf`);
}
