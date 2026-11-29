"use client";
import { CheckCircle2, Send } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { submitInquiry, type InquiryState } from "@/app/actions/inquiry";
import type { ContactTopic, EventType } from "@/lib/types";

type Props = {
  topics: ContactTopic[];
  defaultTopicId?: string;
  lockTopic?: boolean;
  eventTypes?: EventType[]; // when set, shows event fields
  childAge?: boolean;
  submitLabel?: string;
};

export default function ContactForm({ topics, defaultTopicId, lockTopic, eventTypes, childAge, submitLabel = "שליחה" }: Props) {
  const [state, action, pending] = useActionState<InquiryState, FormData>(submitInquiry, null);
  const err = state?.errors ?? {};

  if (state?.ok) {
    return (
      <div className="rounded-[var(--radius-blob)] bg-white p-8 text-center shadow-lg" role="status">
        <CheckCircle2 className="mx-auto mb-3 text-grass" size={56} />
        <p className="text-xl font-bold">{state.message}</p>
      </div>
    );
  }

  const aria = (k: string) => ({ "aria-invalid": Boolean(err[k]) || undefined, "aria-describedby": err[k] ? `${k}-err` : undefined });

  return (
    <form action={action} noValidate className="space-y-4 rounded-[var(--radius-blob)] bg-white p-6 shadow-lg md:p-8">
      {state && !state.ok && <p className="rounded-xl bg-cherry/10 p-3 font-semibold text-cherry" role="alert">{state.message}</p>}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {lockTopic && defaultTopicId ? (
        <input type="hidden" name="topic_id" value={defaultTopicId} />
      ) : (
        <div>
          <label className="label" htmlFor="topic_id">נושא הפנייה *</label>
          <select id="topic_id" name="topic_id" className="field" defaultValue={defaultTopicId ?? ""} required {...aria("topic_id")}>
            <option value="" disabled>בחרו נושא</option>
            {topics.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <FieldError k="topic_id" err={err} />
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="name">שם מלא *</label>
          <input id="name" name="name" className="field" autoComplete="name" required {...aria("name")} />
          <FieldError k="name" err={err} />
        </div>
        <div>
          <label className="label" htmlFor="phone">טלפון *</label>
          <input id="phone" name="phone" type="tel" inputMode="tel" dir="ltr" className="field text-right" autoComplete="tel" required {...aria("phone")} />
          <FieldError k="phone" err={err} />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="email">מייל</label>
        <input id="email" name="email" type="email" dir="ltr" className="field text-right" autoComplete="email" {...aria("email")} />
        <FieldError k="email" err={err} />
      </div>

      {eventTypes && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="event_type">סוג האירוע</label>
            <select id="event_type" name="event_type" className="field" defaultValue="">
              <option value="">לא בטוחים עדיין</option>
              {eventTypes.map((e) => <option key={e.id} value={e.name}>{e.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="event_date">תאריך מבוקש</label>
            <input id="event_date" name="event_date" type="date" className="field" {...aria("event_date")} />
            <FieldError k="event_date" err={err} />
          </div>
          <div>
            <label className="label" htmlFor="kids_count">מספר ילדים משוער</label>
            <input id="kids_count" name="kids_count" type="number" min={1} max={200} inputMode="numeric" className="field" />
          </div>
        </div>
      )}
      {(eventTypes || childAge) && (
        <div>
          <label className="label" htmlFor="child_age">גיל הילד/ה</label>
          <input id="child_age" name="child_age" className="field" />
        </div>
      )}

      <div>
        <label className="label" htmlFor="message">הודעה</label>
        <textarea id="message" name="message" rows={4} className="field" />
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="consent" className="mt-1 h-5 w-5 accent-magenta" {...aria("consent")} />
        <span>קראתי ואני מסכים/ה ל<Link href="/terms" className="underline">מדיניות הפרטיות</Link>, והפרטים ישמשו לחזרה אליי בלבד.</span>
      </label>
      <FieldError k="consent" err={err} />

      <button type="submit" disabled={pending} className="btn w-full bg-magenta text-lg text-white disabled:opacity-60 sm:w-auto">
        <Send size={18} /> {pending ? "שולח..." : submitLabel}
      </button>
    </form>
  );
}

function FieldError({ k, err }: { k: string; err: Record<string, string> }) {
  return err[k] ? <p id={`${k}-err`} className="mt-1 text-sm font-semibold text-cherry">{err[k]}</p> : null;
}
