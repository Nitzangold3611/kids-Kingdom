import CrudEditor from "@/components/admin/CrudEditor";
import HoursForm from "@/components/admin/HoursForm";
import { adminRows, seed } from "@/lib/adminData";
import type { OpeningHour, SpecialHour } from "@/lib/types";

export default async function HoursAdmin() {
  const [hours, special] = await Promise.all([
    adminRows<OpeningHour>("opening_hours", "day", seed.seedHours),
    adminRows<SpecialHour>("special_hours", "date", seed.seedSpecialHours),
  ]);
  return (
    <div className="max-w-4xl space-y-10">
      <HoursForm initial={hours} />
      <div>
        <p className="mb-3 text-ink/70">שעות מיוחדות גוברות על השעות הקבועות בתאריך שלהן, ומוצגות בתחתית האתר 30 יום מראש.</p>
        <CrudEditor table="special_hours" initialRows={special} />
      </div>
    </div>
  );
}
