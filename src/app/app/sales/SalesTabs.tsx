import { Tabs } from "@/components/ui";

export const SalesTabs = ({ active }: { active: string }) => (
  <Tabs
    active={active}
    items={[
      { href: "/app/pos", label: "New sale" },
      { href: "/app/sales", label: "Sale list" },
      { href: "/app/sales/drafts", label: "Drafts" },
      { href: "/app/sales/bookings", label: "Bookings" },
    ]}
  />
);
