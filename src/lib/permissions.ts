// Client-safe permission model. OWNER has everything; other staff get either
// their custom role's list or the defaults for MANAGER / CASHIER.

export const PERMISSION_GROUPS = [
  {
    group: "Counter",
    items: [
      ["dashboard.view", "See the dashboard"],
      ["sales.create", "Make sales, drafts and bookings"],
      ["sales.view", "See sales and invoices"],
      ["sales.backdate", "Change the sale date"],
      ["cashbook.view", "See the cash book"],
      ["expenses.add", "Record expenses"],
    ],
  },
  {
    group: "Stock",
    items: [
      ["stock.view", "See products and stock"],
      ["stock.edit", "Add and edit products"],
      ["stock.approve", "Approve new products"],
      ["stock.transfer", "Move stock and transfer weight"],
      ["procurement.manage", "Receive stock from suppliers"],
      ["cost.view", "See cost price and margin"],
    ],
  },
  {
    group: "People",
    items: [
      ["customers.manage", "Manage customers"],
      ["suppliers.manage", "Manage and pay suppliers"],
      ["repairs.manage", "Take in and deliver repairs"],
      ["dues.collect", "Collect dues"],
    ],
  },
  {
    group: "Admin",
    items: [
      ["reports.view", "See reports and export"],
      ["prices.edit", "Publish gold rates"],
      ["settings.shop", "Change shop setup"],
      ["settings.users", "Manage users and roles"],
      ["settings.billing", "Change the subscription"],
    ],
  },
] as const;

export type Permission = (typeof PERMISSION_GROUPS)[number]["items"][number][0];
export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((g) => g.items.map((i) => i[0])) as Permission[];

const MANAGER_DEFAULT = ALL_PERMISSIONS.filter((p) => !["settings.shop", "settings.users", "settings.billing"].includes(p));
const CASHIER_DEFAULT: Permission[] = [
  "dashboard.view", "sales.create", "sales.view", "stock.view", "repairs.manage", "customers.manage", "dues.collect", "cashbook.view", "expenses.add",
];

export type PermUser = { role: "OWNER" | "MANAGER" | "CASHIER"; customRole?: { permissions: string[] } | null };

export const permissionsFor = (u: PermUser): Permission[] => {
  if (u.role === "OWNER") return ALL_PERMISSIONS;
  if (u.customRole) return u.customRole.permissions.filter((p): p is Permission => (ALL_PERMISSIONS as string[]).includes(p));
  return u.role === "MANAGER" ? MANAGER_DEFAULT : CASHIER_DEFAULT;
};

export const can = (u: PermUser, p: Permission) => permissionsFor(u).includes(p);
