export type OrderStatus = "pending" | "fulfilled" | "cancelled";

export const ORDER_STATUS_LABELS = {
  pending: "Pending",
  fulfilled: "Fulfilled",
  cancelled: "Cancelled",
} satisfies Record<OrderStatus, string>;

export const ORDER_STATUS_TEXT_COLORS = {
  pending: "text-amber-400 dark:text-amber-400",
  fulfilled: "text-foreground dark:text-green-400",
  cancelled: "text-foreground dark:text-red-400",
} satisfies Record<OrderStatus, string>;

export type PaymentStatus =
  | "unpaid"
  | "processing"
  | "paid"
  | "failed"
  | "partially_refunded"
  | "refunded";

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  productName: string;
  variantName?: string;
  sku?: string;
  quantity: number;
  unitPriceAmount: number;
  lineTotalAmount: number;
  createdAt: string;
}

export interface Order {
  id: string;
  customerId?: string;
  customerEmail: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  currency: string;
  subtotalAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  amountRefunded: number;
  stripeCheckoutSessionId?: string;
  stripePaymentIntentId?: string;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
  fulfilledAt?: string;
  cancelledAt?: string;
}
