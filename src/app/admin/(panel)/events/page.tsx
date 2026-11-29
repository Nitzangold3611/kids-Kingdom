import CrudEditor from "@/components/admin/CrudEditor";
import { adminRows, seed } from "@/lib/adminData";

export default async function EventsAdmin() {
  const rows = await adminRows("event_types", "sort_order", seed.seedEventTypes);
  return <div className="max-w-4xl"><CrudEditor table="event_types" initialRows={rows} defaults={{ color: "magenta" }} /></div>;
}
