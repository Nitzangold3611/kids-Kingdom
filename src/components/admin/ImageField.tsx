"use client";
/* eslint-disable @next/next/no-img-element */
import { ImagePlus, Trash2 } from "lucide-react";
import { useState } from "react";
import { browserClient } from "@/lib/supabase/browser";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function ImageField({ id, value, onChange, disabled }: { id: string; value: string; onChange: (url: string) => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function upload(file: File) {
    if (!isSupabaseConfigured) return setError("העלאה תתאפשר אחרי חיבור מסד הנתונים");
    if (file.size > 5 * 1024 * 1024) return setError("הקובץ גדול מ־5MB");
    setBusy(true);
    setError("");
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `uploads/${crypto.randomUUID()}.${ext}`;
    const sb = browserClient();
    const { error } = await sb.storage.from("media").upload(path, file, { cacheControl: "31536000", contentType: file.type });
    setBusy(false);
    if (error) return setError("ההעלאה נכשלה");
    onChange(sb.storage.from("media").getPublicUrl(path).data.publicUrl);
  }

  return (
    <div className="flex items-center gap-3">
      {value ? <img src={value} alt="" className="h-20 w-20 rounded-xl object-cover" /> : <div className="grid h-20 w-20 place-items-center rounded-xl bg-cream text-ink/40"><ImagePlus /></div>}
      <div className="space-y-1">
        <label className={`btn cursor-pointer bg-sky px-4 py-2 text-sm text-white ${disabled ? "pointer-events-none opacity-50" : ""}`}>
          {busy ? "מעלה..." : value ? "החלפת תמונה" : "העלאת תמונה"}
          <input id={id} type="file" accept="image/*" className="sr-only" disabled={disabled || busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        {value && !disabled && (
          <button type="button" onClick={() => onChange("")} className="flex items-center gap-1 text-sm text-cherry"><Trash2 size={14} /> הסרה</button>
        )}
        {error && <p className="text-sm text-cherry">{error}</p>}
      </div>
    </div>
  );
}
