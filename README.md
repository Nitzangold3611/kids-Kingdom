# ממלכת הילדים – אתר המשחקייה

Next.js 16 (App Router, Cache Components) + Tailwind 4 + Supabase. מתארח ב־Netlify.

בלי משתני סביבה האתר רץ ב**מצב הדגמה** עם תוכן לדוגמה (`src/lib/seed.ts`), ואזור הניהול פתוח לצפייה בלבד.

## הרצה מקומית
```bash
npm install
npm run dev        # http://localhost:3000  ·  ניהול: /admin
```

## חיבור Supabase (פעם אחת)
1. יוצרים פרויקט ב־Supabase (אזור Frankfurt – הכי קרוב לישראל).
2. SQL Editor → מריצים את `supabase/schema.sql`, ואחריו `supabase/seed.sql` (תוכן התחלתי).
3. Authentication → Users → **Add user** (מייל + סיסמה) לכל איש צוות, ואז ב־SQL Editor:
   ```sql
   insert into staff (user_id, name, role)
   select id, 'שם', 'admin' from auth.users where email = 'owner@example.com';
   -- role: 'admin' = הכול · 'cashier' = קופה ופניות בלבד
   ```
4. לכרטיסייה הדיגיטלית: Authentication → Providers → **Phone** → מפעילים וממלאים ספק SMS (Twilio / Vonage / MessageBird).
5. מעתיקים את `.env.example` ל־`.env.local` וממלאים URL ו־anon key. ב־Netlify מגדירים את אותם משתנים ב־Site settings → Environment variables.

## מבנה
| נתיב | מה יש שם |
| --- | --- |
| `src/app/(site)` | העמודים הציבוריים |
| `src/app/admin` | אזור הניהול + server actions (`actions.ts`) |
| `src/lib/data.ts` | קריאות תוכן ציבוריות, cached עם תגית `content` |
| `src/lib/adminSchema.ts` | הגדרת שדות לעורכי הניהול |
| `supabase/` | סכמה, RLS, פונקציות כרטיסייה, תוכן התחלתי |

כל שמירה בניהול קוראת ל־`updateTag("content")`, כך שהשינוי מופיע באתר מיד **בלי deploy**.

## מה ממלאים לפני עלייה לאוויר
- פרטי עסק אמיתיים: כתובת, טלפון, וואטסאפ, מייל, שעות (ניהול → פרטי העסק / שעות פעילות)
- תמונות אמיתיות לאירועים, צהרון, אודות ומנות
- נוסח סופי לתקנון/פרטיות והצהרת נגישות (פרטי רכז/ת נגישות)
- דומיין ב־Netlify

## עבודה עם Git
כל השינויים נכנסים לענף `dev`. מיזוג ל־`main` ו־deploy רק אחרי אישור.

תוכן לדוגמה: אחרי עריכת `src/lib/seed.ts` אפשר לייצר מחדש את `supabase/seed.sql` עם `npx tsx scripts/make-seed-sql.ts`.
