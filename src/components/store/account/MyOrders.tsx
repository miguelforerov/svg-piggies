import EditIcon from "@/components/store/icons/Edit";
import TrashIcon from "@/components/store/icons/Trash";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TabsContent } from "@/components/ui/tabs";
import Price from "@/components/store/ui/Price";
import Pagination from "@/components/store/ui/Pagination";
import { ChevronRightIcon } from "lucide-react";
import { useState } from "react";

interface OrderPreview {
  status: string;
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
          <div key={order.reference} className="flex flex-col rounded-t-lg bg-muted gap-2 px-3 md:px-4 pt-2 md:pt-3 pb-4">
            <div className="flex justify-between w-full items-center">
              <div className="font-medium text-lg md:text-xl">{order.status}</div>
              <div className="flex flex-auto justify-end text-muted-foreground gap-2">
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
                <div className="flex justify-start md:justify-end items-center gap-1">
                  <div className="text-sm text-accent-foreground">See Details</div>
                  <ChevronRightIcon className="size-4 text-accent-foreground" aria-hidden="true" />
                </div>
                <div className="flex justify-end gap-4 items-center">
                  <div className="font-medium text-muted-foreground">Total:</div>
                  <Price price={order.price} />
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
          basePath="/account"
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
