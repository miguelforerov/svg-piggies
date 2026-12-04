import { TabsContent } from "@/components/ui/tabs";
import Price from "@/components/store/ui/Price";
import Pagination from "@/components/store/ui/Pagination";
import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";
import { ORDER_STATUS_LABELS, ORDER_STATUS_TEXT_COLORS, type OrderStatus } from "@/types/order";

interface OrderPreview {
  status: OrderStatus;
  reference: string;
  title: string;
  price: string;
  image: string;
}

interface MyOrdersProps {
  tabValue: string;
  orders: OrderPreview[];
}

const ordersPerPage = 5;

export default function MyOrders({ tabValue, orders }: MyOrdersProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(orders.length / ordersPerPage);
  const visibleOrders = orders.slice((currentPage - 1) * ordersPerPage, currentPage * ordersPerPage);

  return (
    <TabsContent value={tabValue}>
      <div className="flex flex-col gap-4">
        {visibleOrders.map((order) => (
          <div key={order.reference} className="flex flex-col rounded-t-lg gap-2 px-3 md:px-4 pt-2 md:pt-3 pb-4 bg-muted">
            <div className="flex justify-between w-full items-center">
              <div className={`font-medium text-lg md:text-xl ${ORDER_STATUS_TEXT_COLORS[order.status]}`}>{ORDER_STATUS_LABELS[order.status]}</div>
              <div className="flex flex-auto justify-end gap-2">
                <div className="text-lg md:text-xl">Order:</div>
                <div className="text-base md:text-xl">{order.reference}</div>
              </div>
            </div>
            <div className="flex flex-col md:flex-row gap-2 md:gap-4 w-full items-start">
              <div className="flex w-full gap-2 md:gap-4">
                <img src={order.image} alt={order.title} className="size-24 rounded-lg object-cover" />
                <div className="flex-auto font-medium text-base">{order.title}</div>
              </div>
              <div className="flex flex-row-reverse w-full md:w-auto justify-between md:flex-col md:gap-4 md:self-stretch">
                <a
                  href={`/account/orders/${encodeURIComponent(order.reference)}`}
                  className="flex justify-start md:justify-end items-center gap-1 text-sm text-accent-foreground hover:text-primary duration-300"
                >
                  See Details
                  <ChevronRightIcon className="size-4" aria-hidden="true" />
                </a>
                <div className="flex justify-end gap-4 items-center">
                  <div className="font-medium text-muted-foreground">Total:</div>
                  <Price blackText price={order.price} />
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-6">
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          basePath="/account/my-orders"
          query=""
          onPageClick={(event) => {
            event.preventDefault();
            const page = Number(new URL(event.currentTarget.href).searchParams.get("page") ?? 1);
            setCurrentPage(page);
          }}
        />
      </div>
    </TabsContent>
  );
}
