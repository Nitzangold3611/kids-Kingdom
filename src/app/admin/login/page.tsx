import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import LoginForm from "@/components/admin/LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "כניסה לניהול", robots: { index: false } };

export default function LoginPage() {
  return (
    <div className="confetti grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-sm rounded-[var(--radius-blob)] bg-white p-8 shadow-xl">
        <Image src="/logo-transparent.png" alt="ממלכת הילדים" width={719} height={267} className="mx-auto mb-6 w-56" />
        <h1 className="mb-4 text-center text-2xl font-bold">כניסה לאזור הניהול</h1>
        {isSupabaseConfigured ? (
          <LoginForm />
        ) : (
          <div className="space-y-3 text-center">
            <p>מסד הנתונים עדיין לא מחובר.</p>
            <Link href="/admin" className="btn bg-magenta text-white">כניסה לתצוגת הדגמה</Link>
          </div>
        )}
      </div>
    </div>
  );
}
