import CrudEditor from "@/components/admin/CrudEditor";
import { adminRows, seed } from "@/lib/adminData";
import type { MenuCategory, MenuItem } from "@/lib/types";

export default async function MenuAdmin() {
  const [cats, items] = await Promise.all([
    adminRows<MenuCategory>("menu_categories", "sort_order", seed.seedMenuCategories),
    adminRows<MenuItem>("menu_items", "sort_order", seed.seedMenuItems),
  ]);
  const options = cats.map((c) => ({ value: c.id, label: c.name }));
  return (
    <div className="grid max-w-6xl gap-10 xl:grid-cols-[2fr_1fr]">
      <CrudEditor table="menu_items" initialRows={items} selectOptions={{ category_id: options }} groupBy="category_id" />
      <CrudEditor table="menu_categories" initialRows={cats} />
    </div>
  );
}
