-- Placeholder content (same as the site's demo mode). Run once after schema.sql, then edit from /admin.

update settings set data = '{"business_name":"ממלכת הילדים","tagline":"משחקייה, אירועים וצהרון – המקום שבו כל ילד הוא מלך","address":"רחוב הדוגמה 1, תל אביב","lat":32.0853,"lng":34.7818,"parking_note":"חניה חינם בחניון הסמוך","phone":"050-000-0000","email":"info@example.com","whatsapp_number":"972500000000","whatsapp_default_message":"היי, אשמח לפרטים על ממלכת הילדים","facebook_url":"","instagram_url":"","announcement":"","entry_price_note":"כניסה לילד – 50 ₪ · מבוגר מלווה – חינם · גרביים חובה"}'::jsonb where id = 1;

update opening_hours set open_time='09:00', close_time='13:00', open_time_2='16:00', close_time_2='20:00', note='' where day=0;

update opening_hours set open_time='09:00', close_time='13:00', open_time_2='16:00', close_time_2='20:00', note='' where day=1;

update opening_hours set open_time='09:00', close_time='13:00', open_time_2='16:00', close_time_2='20:00', note='' where day=2;

update opening_hours set open_time='09:00', close_time='13:00', open_time_2='16:00', close_time_2='20:00', note='' where day=3;

update opening_hours set open_time='09:00', close_time='13:00', open_time_2='16:00', close_time_2='21:00', note='' where day=4;

update opening_hours set open_time='09:00', close_time='14:00', open_time_2=null, close_time_2=null, note='' where day=5;

update opening_hours set open_time=null, close_time=null, open_time_2=null, close_time_2=null, note='אירועים פרטיים בתיאום מראש' where day=6;

insert into contact_topics (name, recipient_email, active, sort_order) values ('שאלה כללית', 'info@example.com', true, 1);
insert into contact_topics (name, recipient_email, active, sort_order) values ('אירועים וימי הולדת', 'info@example.com', true, 2);
insert into contact_topics (name, recipient_email, active, sort_order) values ('צהרון', 'info@example.com', true, 3);
insert into contact_topics (name, recipient_email, active, sort_order) values ('כרטיסייה', 'info@example.com', true, 4);
insert into contact_topics (name, recipient_email, active, sort_order) values ('הצעות ותלונות', 'info@example.com', true, 5);

insert into event_types (name, short_description, includes, duration, kids, price_from, image_url, color, active, sort_order) values ('יום הולדת מלכותי', 'חגיגה שלמה בממלכה – משחק חופשי, מנחה, עוגה וכתר ליום ההולדת.', 'שעתיים וחצי במשחקייה
מנחה צמוד והפעלה
כתר ושרביט לחוגג/ת
פיצה ושתייה לילדים
שולחן מעוצב לעוגה', '2.5 שעות', 'עד 25 ילדים', 1800, '', 'magenta', true, 1);
insert into event_types (name, short_description, includes, duration, kids, price_from, image_url, color, active, sort_order) values ('מסיבת גן וכיתה', 'אירוע לקבוצות גן או כיתה, בבוקר או אחר הצהריים.', 'שעתיים במשחקייה
פעילות מונחית
כיבוד קל', '2 שעות', '20–40 ילדים', 2200, '', 'blue', true, 2);
insert into event_types (name, short_description, includes, duration, kids, price_from, image_url, color, active, sort_order) values ('אירוע משפחתי וחברה', 'סגירת המקום לאירוע פרטי – בריתות, חנוכת בית או יום כיף לעובדים.', 'סגירת המשחקייה לאירוע
התאמת קייטרינג
צוות מפעילים', 'בתיאום', 'בתיאום', null, '', 'green', true, 3);

insert into pages (slug, title, intro, body, image_url, faq) values ('afterschool', 'הצהרון של ממלכת הילדים', 'צהרון חם ושמח לילדי גן וכיתות א׳–ב׳, עם ארוחה חמה, הכנת שיעורים ומשחק במשחקייה.', '## סדר היום
- 13:00 – איסוף וארוחת צהריים חמה
- 14:00 – הכנת שיעורים ופעילות שקטה
- 15:00 – חוגים ופעילות יצירה
- 16:00 – משחק חופשי במשחקייה
- 17:00 – פרי וארוחת ארבע, איסוף הורים

## למי זה מתאים
ילדים בגילאי 3–8. קבוצות קטנות וצוות קבוע שמכיר כל ילד בשמו.', '', '[{"q":"עד איזו שעה הצהרון פועל?","a":"עד 17:00, עם אפשרות להארכה עד 18:00 בתיאום."},{"q":"האם יש הסעות?","a":"יש איסוף רגלי מבתי הספר הסמוכים. פרטים בטלפון."},{"q":"איך נרשמים?","a":"ממלאים את טופס ההתעניינות בעמוד ונחזור אליכם."}]'::jsonb) on conflict (slug) do nothing;

insert into pages (slug, title, intro, body, image_url, faq) values ('about', 'אודות ממלכת הילדים', 'משחקייה משפחתית שנבנתה מתוך אהבה לילדים – מקום בטוח, נקי ושמח.', '## הסיפור שלנו
כאן יופיע הסיפור של המקום – מי הקים אותו, למה, ומה חשוב לכם.

## בטיחות וניקיון
- מתקנים שעוברים בדיקת בטיחות תקופתית
- ניקוי וחיטוי יומי
- צוות מוסמך בעזרה ראשונה

## תקנון המקום
- כניסה בגרביים בלבד
- ילדים עד גיל 10
- נוכחות מבוגר מלווה חובה', '', '[]'::jsonb) on conflict (slug) do nothing;

insert into menu_categories (name, sort_order) values ('שתייה חמה', 1);
insert into menu_categories (name, sort_order) values ('שתייה קרה', 2);
insert into menu_categories (name, sort_order) values ('כריכים ומאפים', 3);
insert into menu_categories (name, sort_order) values ('לילדים', 4);
insert into menu_categories (name, sort_order) values ('מתוקים', 5);

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'הפוך', 'קטן / גדול', 12, '', array[]::text[], true, 1 from menu_categories where name = 'שתייה חמה' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'שוקו חם', 'עם קצפת', 12, '', array[]::text[], true, 2 from menu_categories where name = 'שתייה חמה' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'לימונענע', 'גרוס, טבעי', 14, '', array['טבעוני']::text[], true, 1 from menu_categories where name = 'שתייה קרה' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'בקבוק מים', '', 6, '', array[]::text[], true, 2 from menu_categories where name = 'שתייה קרה' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'טוסט גבינה', 'לחם מחמצת, גבינה צהובה, ירקות בצד', 28, '', array[]::text[], true, 1 from menu_categories where name = 'כריכים ומאפים' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'בורקס גבינה', '', 14, '', array[]::text[], true, 2 from menu_categories where name = 'כריכים ומאפים' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'מגש ילדים', 'שניצלונים, צ׳יפס וירקות', 32, '', array[]::text[], true, 1 from menu_categories where name = 'לילדים' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'פנקייקים', '3 יחידות עם סילאן', 22, '', array[]::text[], true, 2 from menu_categories where name = 'לילדים' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'גלידה', 'כדור / שני כדורים', 10, '', array['ללא גלוטן']::text[], true, 1 from menu_categories where name = 'מתוקים' limit 1;

insert into menu_items (category_id, name, description, price, image_url, tags, available, sort_order) select id, 'עוגיית שוקולד צ׳יפס', '', 9, '', array[]::text[], true, 2 from menu_categories where name = 'מתוקים' limit 1;

insert into punch_card_types (name, entries, price, valid_months, active, sort_order) values ('כרטיסייה 10 כניסות', 10, 400, 6, true, 1);
insert into punch_card_types (name, entries, price, valid_months, active, sort_order) values ('כרטיסייה 20 כניסות', 20, 720, 12, true, 2);
