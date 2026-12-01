import { Tabs } from "@/components/ui";

export const CashbookTabs = ({ active, qs }: { active: string; qs: string }) => (
  <Tabs
    active={`${active}${qs}`}
    items={[
      { href: `/app/cashbook${qs}`, label: "Day book" },
      { href: `/app/cashbook/expenses${qs}`, label: "Expenses" },
      { href: `/app/cashbook/payments${qs}`, label: "Payments by method" },
      { href: `/app/cashbook/card${qs}`, label: "Card payments" },
      { href: `/app/cashbook/dues${qs}`, label: "Due payments" },
    ]}
  />
);
