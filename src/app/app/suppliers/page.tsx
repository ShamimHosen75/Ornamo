import { requireUser } from "@/lib/auth";
import { PartyList } from "../parties/PartyList";

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const { shopId } = await requireUser("suppliers.manage");
  return <PartyList shopId={shopId} type="SUPPLIER" q={q} />;
}
