"use server";
import { getContactTopics } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { publicClient } from "@/lib/supabase/public";

export type InquiryState = { ok: boolean; message: string; errors?: Record<string, string> } | null;

const str = (f: FormData, k: string, max = 500) => String(f.get(k) ?? "").trim().slice(0, max);

export async function submitInquiry(_prev: InquiryState, form: FormData): Promise<InquiryState> {
  if (str(form, "website")) return { ok: true, message: "תודה!" }; // honeypot

  const name = str(form, "name", 100);
  const phone = str(form, "phone", 30);
  const email = str(form, "email", 120);
  const message = str(form, "message", 3000);
  const topicId = str(form, "topic_id", 60);
  const eventType = str(form, "event_type", 100) || null;
  const eventDate = str(form, "event_date", 10) || null;
  const kids = str(form, "kids_count", 4);
  const childAge = str(form, "child_age", 20) || null;

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = "נא למלא שם";
  if (!/^[\d\-+ ()]{9,}$/.test(phone)) errors.phone = "נא למלא מספר טלפון תקין";
  if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.email = "כתובת המייל לא תקינה";
  if (!topicId) errors.topic_id = "נא לבחור נושא";
  if (eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) errors.event_date = "תאריך לא תקין";
  if (!form.get("consent")) errors.consent = "יש לאשר את מדיניות הפרטיות";
  if (Object.keys(errors).length) return { ok: false, message: "יש כמה שדות שצריך לתקן", errors };

  const topics = await getContactTopics();
  const topic = topics.find((t) => t.id === topicId);

  const row = {
    topic_id: isSupabaseConfigured && topic ? topic.id : null,
    topic_name: topic?.name ?? "כללי",
    name, phone, email, message,
    event_type: eventType,
    event_date: eventDate,
    kids_count: kids ? Number(kids) || null : null,
    child_age: childAge,
  };

  if (!isSupabaseConfigured) {
    console.log("[demo] inquiry", row);
    return { ok: true, message: "תודה! הפנייה התקבלה ונחזור אליכם בהקדם. (מצב הדגמה – הפנייה לא נשמרה)" };
  }

  const { error } = await publicClient().from("inquiries").insert(row);
  if (error) {
    console.error("[inquiry]", error.message);
    return { ok: false, message: "משהו השתבש בשליחה. אפשר לנסות שוב או לפנות אלינו בוואטסאפ." };
  }

  await notifyByEmail(topic?.recipient_email, row).catch((e) => console.error("[inquiry email]", e));
  return { ok: true, message: "תודה! הפנייה התקבלה ונחזור אליכם בהקדם." };
}

async function notifyByEmail(to: string | undefined, row: Record<string, unknown>) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM;
  if (!key || !from || !to) return;
  const labels: Record<string, string> = {
    topic_name: "נושא", name: "שם", phone: "טלפון", email: "מייל", message: "הודעה",
    event_type: "סוג אירוע", event_date: "תאריך מבוקש", kids_count: "מספר ילדים", child_age: "גיל",
  };
  const esc = (v: unknown) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  const html = `<div dir="rtl" style="font-family:Arial">${Object.entries(labels)
    .filter(([k]) => row[k])
    .map(([k, l]) => `<p><b>${l}:</b> ${esc(row[k])}</p>`)
    .join("")}</div>`;
  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject: `פנייה חדשה מהאתר – ${row.topic_name}`, html, reply_to: row.email || undefined }),
  });
}
