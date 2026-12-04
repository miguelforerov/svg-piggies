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
import { useState } from "react";

interface WishListPreview {
  id: string;
  title: string;
  price: string;
  image: string;
}

interface WhishListProps {
  tabValue: string;
  items: WishListPreview[];
}

const itemsPerPage = 5;

export default function WhishList({ tabValue, items }: WhishListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = Math.ceil(items.length / itemsPerPage);
  const visibleItems = items.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <TabsContent value={tabValue}>
      <div className="flex flex-col gap-4">
        {visibleItems.map((item) => (
          <div key={item.id} className="rounded-lg bg-muted p-4">
            <div className="flex flex-col md:flex-row gap-4 w-full items-start">
              <div className="flex flex-col md:flex-row items-center md:items-start w-full gap-2 md:gap-4">
                <img src={item.image} alt={item.title} className="max-w-60 md:size-40 rounded-lg object-cover" />
                <div className="flex-auto font-medium md:text-base">{item.title}</div>
              </div>
              <div className="flex w-full md:w-auto justify-between flex-col-reverse md:flex-col gap-4 md:self-stretch">
                <div className="flex flex-col items-center md:items-end gap-2">
                  <Button type="button" variant="default" className="px-6 w-full md:w-auto">Buy Now</Button>
                  <Button type="button" variant="secondary" className="px-4 w-full md:w-auto">Add to Cart</Button>
                </div>
                <div className="flex justify-center md:justify-end gap-4 items-center">
                  <div className="font-medium text-muted-foreground">Price:</div>
                  <div>
                    <Price price={item.price} originalPrice="8,99" priceOrder="original-first" />
                  </div>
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
          basePath="/account/wish-list"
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
