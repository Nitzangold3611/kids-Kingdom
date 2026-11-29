import type { Metadata } from "next";
import PageHero from "@/components/PageHero";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "הצהרת נגישות" };

export default async function AccessibilityPage() {
  const s = await getSettings();
  return (
    <>
      <PageHero title="הצהרת נגישות" color="sky" />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8 text-lg leading-relaxed">
        <p>אנו רואים חשיבות רבה בהנגשת האתר לכלל הגולשים, ובכלל זה אנשים עם מוגבלות. האתר נבנה בהתאם להנחיות תקן ישראלי 5568 ברמה AA.</p>
        <ul className="list-disc space-y-1 ps-6">
          <li>ניווט מלא במקלדת וסימון פוקוס ברור</li>
          <li>תמיכה בקוראי מסך וטקסט חלופי לתמונות</li>
          <li>ניגודיות צבעים מספקת והגדלת טקסט עד 200%</li>
          <li>כיבוי אנימציות למי שהגדיר זאת במכשיר</li>
        </ul>
        <p>נתקלתם בבעיה? נשמח לשמוע: <a className="underline" href={`mailto:${s.email}`}>{s.email}</a> · <span dir="ltr">{s.phone}</span></p>
        <p className="text-sm text-ink/60">יש להשלים את פרטי רכז/ת הנגישות ונגישות המקום הפיזי לפני העלייה לאוויר.</p>
      </div>
    </>
  );
}
