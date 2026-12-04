import type { OrderStatus } from "@/types/order";

export const temporaryOrders = Array.from({ length: 10 }, (_, index) => ({
  status: (index === 2 ? "cancelled" : index % 3 === 0 ? "pending" : "fulfilled") as OrderStatus,
  reference: String(82095422925 + index),
  title: `Custom SVG Design ${index + 1}`,
  price: "3.99",
  image: "/images/product-placeholder.jpg",
  fileTypes: "svg, png, dxf, pdf",
  fileName: "Product_File.zip",
  fileSize: "3.4 MB",
  downloaded: "30 November 2026",
  receiptNumber: String(4098034 + index),
  date: "09:30 pm, Monday 30 december 2026",
  originalPrice: "8.99",
  discount: "5.00",
  salesTax: "0.00",
  paymentMethod: "Stripe",
  tax: "0.00",
  total: "3.99",
}));
