export const PLANS = [
  {
    id: "STARTER",
    name: "Starter",
    tagline: "One counter, one owner.",
    monthly: 2500,
    yearly: 25000,
    features: ["1 shop, 2 staff logins", "Counter sales with barcode", "Karat-wise stock & vault", "Customer dues & ledger", "Daily cash book"],
  },
  {
    id: "BUSINESS",
    name: "Business",
    tagline: "For busy showrooms.",
    monthly: 4900,
    yearly: 49000,
    popular: true,
    features: ["Everything in Starter", "Unlimited staff with roles", "Procurement & supplier ledger", "Repairs & custom orders", "Reports with CSV export", "SMS receipt (coming soon)"],
  },
  {
    id: "ENTERPRISE",
    name: "Chain",
    tagline: "Several branches, one view.",
    monthly: 8900,
    yearly: 89000,
    features: ["Everything in Business", "Multiple branches", "Owner dashboard across shops", "Priority phone support", "On-site setup & training"],
  },
] as const;
