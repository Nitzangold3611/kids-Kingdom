import type { Metadata } from "next";
import PageHero from "@/components/PageHero";

export const metadata: Metadata = { title: "תקנון ומדיניות פרטיות" };

export default function TermsPage() {
  return (
    <>
      <PageHero title="תקנון ומדיניות פרטיות" color="royal" />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8 text-lg leading-relaxed">
        <p>הפרטים שנמסרים בטפסי האתר (שם, טלפון, מייל ופרטי האירוע) משמשים אך ורק לחזרה אליכם ולמתן השירות, ואינם מועברים לצד שלישי.</p>
        <p>בכרטיסייה הדיגיטלית נשמרים מספר הטלפון, יתרת הכניסות והיסטוריית הניקובים לצורך ניהול הכרטיסייה.</p>
        <p>ניתן לבקש עיון או מחיקה של המידע בפנייה אלינו.</p>
        <p className="text-sm text-ink/60">טיוטה – יש להשלים נוסח סופי מול בעל העסק.</p>
      </div>
    </>
  );
}
