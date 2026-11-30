import { Tabs } from "@/components/ui";

export const SettingsTabs = ({ active }: { active: string }) => (
  <Tabs
    active={active}
    items={[
      { href: "/app/settings", label: "Shop & staff" },
      { href: "/app/settings/prices", label: "Price setting" },
      { href: "/app/settings/payment-methods", label: "Payment methods" },
      { href: "/app/settings/subscription", label: "Subscription" },
    ]}
  />
);
