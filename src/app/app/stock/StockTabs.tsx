import { Tabs } from "@/components/ui";

export const StockTabs = ({ active }: { active: string }) => (
  <Tabs
    active={active}
    items={[
      { href: "/app/stock", label: "Product list" },
      { href: "/app/stock/sold", label: "Sold products" },
      { href: "/app/stock/karat", label: "Karat list" },
      { href: "/app/stock/transfer", label: "Weight transfer" },
    ]}
  />
);
