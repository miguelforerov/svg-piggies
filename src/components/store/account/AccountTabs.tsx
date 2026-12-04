import HeartIcon from "@/components/store/icons/Heart";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import PersonalInformation from "./PersonalInformation";
import MyOrders from "./MyOrders";
import WhishList from "./WhishList";
import { temporaryOrders } from "./temporaryOrders";

interface AccountTabsProps {
  activeTab: AccountTab;
  user: {
    firstName: string;
    lastName: string;
    email: string;
  };
}

export const accountTabs = {
  personalInformation: "personal-information",
  myOrders: "my-orders",
  wishList: "wish-list",
} as const;

export type AccountTab = (typeof accountTabs)[keyof typeof accountTabs];

const temporaryWhishList = Array.from({ length: 10 }, (_, index) => ({
  id: String(index + 1),
  title: `Custom SVG Design ${index + 1}`,
  price: (25 + index * 5).toFixed(2),
  image: "/images/product-placeholder.jpg",
}));

export default function AccountTabs({ activeTab, user }: AccountTabsProps) {

  return (
    <Tabs value={activeTab} className="w-full gap-4">
      <TabsList className="flex-wrap w-full justify-start overflow-x-auto">
        <TabsTrigger value={accountTabs.personalInformation} render={<a href="/account/personal-information" />}>Personal Information</TabsTrigger>
        <TabsTrigger value={accountTabs.myOrders} render={<a href="/account/my-orders" />}>My Orders</TabsTrigger>
        <TabsTrigger value={accountTabs.wishList} render={<a href="/account/wish-list" />}>
          <HeartIcon className="size-4" />
          Whish List
        </TabsTrigger>
      </TabsList>
      {activeTab === accountTabs.personalInformation && <PersonalInformation tabValue={activeTab} user={user} />}
      {activeTab === accountTabs.myOrders && <MyOrders tabValue={activeTab} orders={temporaryOrders} />}
      {activeTab === accountTabs.wishList && <WhishList tabValue={activeTab} items={temporaryWhishList} />}
    </Tabs>
  );
}
