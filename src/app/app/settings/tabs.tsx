import { Tabs } from "@/components/ui";

export const SettingsTabs = ({ active }: { active: string }) => (
  <Tabs
    active={active}
    items={[
      { href: "/app/settings", label: "Software setup" },
      { href: "/app/settings/users", label: "Users" },
      { href: "/app/settings/roles", label: "Roles & permissions" },
      { href: "/app/settings/prices", label: "Price setting" },
      { href: "/app/settings/payment-methods", label: "Payment methods" },
      { href: "/app/settings/subscription", label: "Subscription" },
    ]}
  />
);
