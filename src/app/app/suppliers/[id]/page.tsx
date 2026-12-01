import { requireUser } from "@/lib/auth";
import { PartyDetail } from "../../parties/PartyDetail";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { shopId } = await requireUser("suppliers.manage");
  return <PartyDetail shopId={shopId} id={id} type="SUPPLIER" />;
}
