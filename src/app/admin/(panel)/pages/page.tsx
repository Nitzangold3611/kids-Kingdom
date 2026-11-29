import PageForm from "@/components/admin/PageForm";
import { getPage } from "@/lib/data";

export default async function PagesAdmin() {
  const [after, about] = await Promise.all([getPage("afterschool"), getPage("about")]);
  return (
    <div className="max-w-4xl space-y-10">
      <PageForm initial={after} label="עמוד הצהרון" />
      <PageForm initial={about} label="עמוד אודותינו" />
    </div>
  );
}
