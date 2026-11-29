import Cashier from "@/components/admin/Cashier";
import IssueCard from "@/components/admin/IssueCard";
import { adminRows, seed } from "@/lib/adminData";
import type { PunchCardType } from "@/lib/types";

export default async function CashierPage() {
  const types = await adminRows<PunchCardType>("punch_card_types", "sort_order", seed.seedPunchCardTypes);
  return (
    <div className="grid max-w-6xl gap-10 xl:grid-cols-[3fr_2fr]">
      <Cashier />
      <IssueCard types={types.filter((t) => t.active)} />
    </div>
  );
}
