import CrudEditor from "@/components/admin/CrudEditor";
import { adminRows, seed } from "@/lib/adminData";

export default async function TopicsAdmin() {
  const rows = await adminRows("contact_topics", "sort_order", seed.seedTopics);
  return (
    <div className="max-w-3xl space-y-3">
      <p className="text-ink/70">הנושאים מופיעים ברשימה בטופס יצירת הקשר. כל פנייה נשלחת למייל של הנושא שנבחר ונשמרת בתיבת הפניות.</p>
      <CrudEditor table="contact_topics" initialRows={rows} />
    </div>
  );
}
