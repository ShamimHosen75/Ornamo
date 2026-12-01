import { DraftList } from "../DraftList";

export default async function DraftsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; saved?: string }> }) {
  return <DraftList kind="DRAFT" sp={await searchParams} />;
}
