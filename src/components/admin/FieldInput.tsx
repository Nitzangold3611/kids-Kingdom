"use client";
import type { Field } from "@/lib/adminSchema";
import ImageField from "./ImageField";

export default function FieldInput({ field, value, onChange, idPrefix, options, disabled }: {
  field: Field; value: unknown; onChange: (v: unknown) => void; idPrefix: string; options?: { value: string; label: string }[]; disabled?: boolean;
}) {
  const id = `${idPrefix}-${field.name}`;
  const label = <label className="label" htmlFor={id}>{field.label}{field.required && " *"}</label>;
  const help = field.help && <p className="mt-1 text-xs text-ink/60">{field.help}</p>;
  switch (field.type) {
    case "boolean":
      return (
        <label className="flex items-center gap-2 font-semibold">
          <input id={id} type="checkbox" className="h-5 w-5 accent-magenta" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} disabled={disabled} />
          {field.label}
        </label>
      );
    case "textarea":
      return <div>{label}<textarea id={id} rows={4} className="field" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} disabled={disabled} />{help}</div>;
    case "image":
      return <div>{label}<ImageField id={id} value={String(value ?? "")} onChange={onChange} disabled={disabled} /></div>;
    case "select":
      return (
        <div>{label}
          <select id={id} className="field" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} disabled={disabled}>
            <option value="">בחירה...</option>
            {(options ?? field.options ?? []).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      );
    case "tags":
      return <div>{label}<input id={id} className="field" value={Array.isArray(value) ? value.join(", ") : String(value ?? "")} onChange={(e) => onChange(e.target.value)} disabled={disabled} />{help}</div>;
    default:
      return (
        <div>{label}
          <input id={id} type={field.type === "number" ? "number" : field.type === "email" ? "email" : "text"} dir={field.type === "email" ? "ltr" : undefined}
            className="field" value={value === null || value === undefined ? "" : String(value)} onChange={(e) => onChange(e.target.value)} disabled={disabled} />
          {help}
        </div>
      );
  }
}
