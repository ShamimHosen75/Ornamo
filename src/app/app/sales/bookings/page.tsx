import { DraftList } from "../DraftList";

export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; saved?: string }> }) {
  return <DraftList kind="BOOKING" sp={await searchParams} />;
}
