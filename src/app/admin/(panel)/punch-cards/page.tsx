import CrudEditor from "@/components/admin/CrudEditor";
import IssueCard from "@/components/admin/IssueCard";
import { adminRows, seed } from "@/lib/adminData";
import type { PunchCardType } from "@/lib/types";

export default async function PunchCardsAdmin() {
  const types = await adminRows<PunchCardType>("punch_card_types", "sort_order", seed.seedPunchCardTypes);
  return (
    <div className="grid max-w-6xl gap-10 xl:grid-cols-2">
      <IssueCard types={types.filter((t) => t.active)} />
      <CrudEditor table="punch_card_types" initialRows={types} />
    </div>
  );
}
