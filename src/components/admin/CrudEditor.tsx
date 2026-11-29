"use client";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { deleteRow, saveRow } from "@/app/admin/actions";
import { TABLES, type TableName } from "@/lib/adminSchema";
import FieldInput from "./FieldInput";

type Row = Record<string, unknown> & { id: string };

export default function CrudEditor({ table, initialRows, selectOptions, defaults = {}, groupBy }: {
  table: TableName;
  initialRows: Row[];
  selectOptions?: Record<string, { value: string; label: string }[]>;
  defaults?: Record<string, unknown>;
  groupBy?: string; // field name with select options, for grouped display
}) {
  const def = TABLES[table];
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const open = (row?: Row) => {
    setMsg(null);
    setEditing(row ? row.id : "new");
    setDraft(row ? { ...row } : { active: true, available: true, sort_order: rows.length + 1, ...defaults });
  };

  const save = () =>
    start(async () => {
      const id = editing === "new" ? null : editing;
      const res = await saveRow(table, id, draft);
      setMsg({ ok: res.ok, text: res.message ?? "נשמר" });
      if (res.ok && res.data) {
        const saved = res.data as Row;
        setRows((r) => (id ? r.map((x) => (x.id === id ? saved : x)) : [...r, saved]));
        setEditing(null);
      }
    });

  const remove = (row: Row) => {
    if (!confirm(`למחוק את "${String(row[def.titleField])}"?`)) return;
    start(async () => {
      const res = await deleteRow(table, row.id);
      setMsg({ ok: res.ok, text: res.message ?? "" });
      if (res.ok) setRows((r) => r.filter((x) => x.id !== row.id));
    });
  };

  const form = (
    <div className="space-y-4 rounded-2xl border-2 border-magenta bg-white p-5">
      <div className="grid gap-4 md:grid-cols-2">
        {def.fields.map((f) => (
          <div key={f.name} className={f.type === "textarea" || f.type === "image" ? "md:col-span-2" : ""}>
            <FieldInput field={f} value={draft[f.name]} onChange={(v) => setDraft((d) => ({ ...d, [f.name]: v }))} idPrefix={`${table}-${editing}`} options={selectOptions?.[f.name]} />
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={save} disabled={pending} className="btn bg-magenta text-white">{pending ? "שומר..." : "שמירה"}</button>
        <button type="button" onClick={() => setEditing(null)} className="btn bg-white text-ink"><X size={16} /> ביטול</button>
      </div>
    </div>
  );

  const groups = groupBy && selectOptions?.[groupBy]
    ? [...selectOptions[groupBy].map((o) => ({ key: o.value, label: o.label })), { key: "", label: "ללא קטגוריה" }]
    : [{ key: "*", label: "" }];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{def.title}</h2>
        <button type="button" onClick={() => open()} className="btn bg-grass px-4 py-2 text-white"><Plus size={18} /> הוספה</button>
      </div>
      {msg && <p role="status" className={`rounded-xl p-3 font-semibold ${msg.ok ? "bg-grass/15 text-royal" : "bg-cherry/10 text-cherry"}`}>{msg.text}</p>}
      {editing === "new" && form}
      {groups.map((g) => {
        const list = g.key === "*" ? rows : rows.filter((r) => String(r[groupBy!] ?? "") === g.key);
        if (!list.length) return null;
        return (
          <div key={g.key} className="space-y-2">
            {g.label && <h3 className="pt-2 text-lg font-bold text-magenta">{g.label}</h3>}
            <ul className="space-y-2">
              {list.map((row) => (
                <li key={row.id}>
                  {editing === row.id ? form : (
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-white p-4 shadow-sm">
                      <div className="min-w-0">
                        <p className="truncate font-bold">{String(row[def.titleField] || "—")}</p>
                        <p className="truncate text-sm text-ink/60">{summary(row).join(" · ")}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button type="button" onClick={() => open(row)} aria-label="עריכה" className="grid h-10 w-10 place-items-center rounded-full bg-sky/15 text-sky"><Pencil size={18} /></button>
                        <button type="button" onClick={() => remove(row)} aria-label="מחיקה" className="grid h-10 w-10 place-items-center rounded-full bg-cherry/10 text-cherry"><Trash2 size={18} /></button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {rows.length === 0 && editing !== "new" && <p className="text-ink/60">אין עדיין פריטים.</p>}
    </section>
  );
}

function summary(row: Record<string, unknown>) {
  const out: string[] = [];
  if (row.price !== undefined && row.price !== null) out.push(`${row.price} ₪`);
  if (row.price_from !== undefined) out.push(row.price_from === null ? "מחיר בהתאמה" : `מ־${row.price_from} ₪`);
  if (row.entries) out.push(`${row.entries} כניסות`);
  if (row.recipient_email) out.push(String(row.recipient_email));
  if (row.date) out.push(`${row.date} · ${row.closed ? "סגור" : `${row.open_time ?? ""}–${row.close_time ?? ""}`}`);
  if (row.active === false || row.available === false) out.push("מוסתר / לא זמין");
  return out;
}
