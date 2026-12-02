import HeartIcon from "@/components/store/icons/Heart";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PersonalInformation from "./PersonalInformation";
import MyOrders from "./MyOrders";
import WhishList from "./WhishList";

interface AccountTabsProps {
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

const accountTabs = {
  personalInformation: "personal-information",
  myOrders: "my-orders",
  wishList: "wish-list",
} as const;

const temporaryOrders = Array.from({ length: 10 }, (_, index) => ({
  status: index % 3 === 0 ? "Pending" : "Fulfilled",
  reference: String(1001 + index),
  title: `Custom SVG Design ${index + 1}`,
  price: (25 + index * 5).toFixed(2),
  image: "/images/product-placeholder.jpg",
}));

const temporaryWhishList = Array.from({ length: 10 }, (_, index) => ({
  id: String(index + 1),
  title: `Custom SVG Design ${index + 1}`,
  price: (25 + index * 5).toFixed(2),
  image: "/images/product-placeholder.jpg",
}));

export default function AccountTabs({ user }: AccountTabsProps) {
  const fullName = [user.firstName.trim(), user.lastName.trim()].filter(Boolean).join(" ");

  return (
    <Tabs defaultValue={accountTabs.personalInformation} className="w-full gap-4">
      <TabsList className="flex-wrap w-full justify-start overflow-x-auto">
        <TabsTrigger value={accountTabs.personalInformation}>Personal Information</TabsTrigger>
        <TabsTrigger value={accountTabs.myOrders}>My Orders</TabsTrigger>
        <TabsTrigger value={accountTabs.wishList}>
          <HeartIcon className="size-4" />
          Whish List
        </TabsTrigger>
      </TabsList>
      <PersonalInformation tabValue={accountTabs.personalInformation} user={user} />
      <MyOrders tabValue={accountTabs.myOrders} orders={temporaryOrders} />
      <WhishList tabValue={accountTabs.wishList} items={temporaryWhishList} />
    </Tabs>
  );
}
