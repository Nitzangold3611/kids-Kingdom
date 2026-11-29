import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import AdminNav from "@/components/admin/AdminNav";
import { getAdminCtx } from "@/lib/admin";

export const metadata: Metadata = { title: "ניהול", robots: { index: false } };

async function Gate({ children }: { children: React.ReactNode }) {
  const ctx = await getAdminCtx();
  if (!ctx) redirect("/admin/login");
  return (
    <div className="flex min-h-screen flex-col bg-[#f6f3ee] lg:flex-row">
      <AdminNav role={ctx.role} name={ctx.name} demo={ctx.mode === "demo"} />
      <main className="min-w-0 flex-1 p-4 md:p-8">
        {ctx.mode === "demo" && (
          <p className="mb-5 rounded-2xl bg-sun/50 p-3 text-sm font-semibold">
            מצב הדגמה: מוצג תוכן לדוגמה ואי אפשר לשמור. אחרי חיבור Supabase (קובץ README) הכול נשמר ומתעדכן באתר מיד.
          </p>
        )}
        {children}
      </main>
    </div>
  );
}

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="grid min-h-screen place-items-center">טוען...</div>}>
      <Gate>{children}</Gate>
    </Suspense>
  );
}
