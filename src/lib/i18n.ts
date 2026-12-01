// Small UI dictionary. English is the source; Bangla covers navigation, the top
// bar and common actions. Add keys here as more screens get translated.
export type Lang = "EN" | "BN";

const bn: Record<string, string> = {
  Counter: "কাউন্টার",
  Stock: "স্টক",
  "People & work": "মানুষ ও কাজ",
  "Insight & setup": "রিপোর্ট ও সেটআপ",
  Dashboard: "ড্যাশবোর্ড",
  "New sale": "নতুন বিক্রি",
  "Sales & invoices": "বিক্রি ও ইনভয়েস",
  "Drafts & bookings": "ড্রাফট ও বুকিং",
  "Cash book": "ক্যাশ বুক",
  Products: "পণ্য",
  "Karat-wise stock": "ক্যারেট অনুযায়ী স্টক",
  Vault: "ভল্ট",
  Transfers: "স্থানান্তর",
  "Weight transfer": "ওজন স্থানান্তর",
  Procurement: "ক্রয়",
  Customers: "গ্রাহক",
  Suppliers: "সরবরাহকারী",
  "Repairs & orders": "মেরামত ও অর্ডার",
  Dues: "বাকি",
  Reports: "রিপোর্ট",
  "Price setting": "দাম নির্ধারণ",
  "Payment methods": "পেমেন্ট মাধ্যম",
  Settings: "সেটিংস",
  "Users & roles": "ইউজার ও রোল",
  "Log out": "লগ আউট",
  "Search menu": "মেনু খুঁজুন",
  "No menu matches": "কোনো মেনু পাওয়া যায়নি",
  "Collapse menu": "মেনু ছোট করুন",
  "Expand menu": "মেনু বড় করুন",
  "Live rate": "আজকের দর",
  "No rate set yet. Set today's rate": "এখনও দর দেওয়া হয়নি। আজকের দর দিন",
  "Choose a plan": "প্ল্যান বাছুন",
  owner: "মালিক",
  manager: "ম্যানেজার",
  cashier: "ক্যাশিয়ার",
};

export const t = (lang: Lang | undefined, s: string) => (lang === "BN" ? bn[s] ?? s : s);
