// Demo content used until Supabase is connected. Everything here is placeholder
// text and must be replaced with the client's real details from the admin area.
import type {
  ContactTopic,
  ContentPage,
  EventType,
  MenuCategory,
  MenuItem,
  OpeningHour,
  PunchCardType,
  Settings,
  SpecialHour,
} from "./types";

export const seedSettings: Settings = {
  business_name: "ממלכת הילדים",
  tagline: "משחקייה, אירועים וצהרון – המקום שבו כל ילד הוא מלך",
  address: "רחוב הדוגמה 1, תל אביב",
  lat: 32.0853,
  lng: 34.7818,
  parking_note: "חניה חינם בחניון הסמוך",
  phone: "050-000-0000",
  email: "info@example.com",
  whatsapp_number: "972500000000",
  whatsapp_default_message: "היי, אשמח לפרטים על ממלכת הילדים",
  facebook_url: "",
  instagram_url: "",
  announcement: "",
  entry_price_note: "כניסה לילד – 50 ₪ · מבוגר מלווה – חינם · גרביים חובה",
};

export const seedHours: OpeningHour[] = [
  { id: "h0", day: 0, open_time: "09:00", close_time: "13:00", open_time_2: "16:00", close_time_2: "20:00", note: "" },
  { id: "h1", day: 1, open_time: "09:00", close_time: "13:00", open_time_2: "16:00", close_time_2: "20:00", note: "" },
  { id: "h2", day: 2, open_time: "09:00", close_time: "13:00", open_time_2: "16:00", close_time_2: "20:00", note: "" },
  { id: "h3", day: 3, open_time: "09:00", close_time: "13:00", open_time_2: "16:00", close_time_2: "20:00", note: "" },
  { id: "h4", day: 4, open_time: "09:00", close_time: "13:00", open_time_2: "16:00", close_time_2: "21:00", note: "" },
  { id: "h5", day: 5, open_time: "09:00", close_time: "14:00", open_time_2: null, close_time_2: null, note: "" },
  { id: "h6", day: 6, open_time: null, close_time: null, open_time_2: null, close_time_2: null, note: "אירועים פרטיים בתיאום מראש" },
];

export const seedSpecialHours: SpecialHour[] = [];

export const seedTopics: ContactTopic[] = [
  { id: "t1", name: "שאלה כללית", recipient_email: "info@example.com", active: true, sort_order: 1 },
  { id: "t2", name: "אירועים וימי הולדת", recipient_email: "info@example.com", active: true, sort_order: 2 },
  { id: "t3", name: "צהרון", recipient_email: "info@example.com", active: true, sort_order: 3 },
  { id: "t4", name: "כרטיסייה", recipient_email: "info@example.com", active: true, sort_order: 4 },
  { id: "t5", name: "הצעות ותלונות", recipient_email: "info@example.com", active: true, sort_order: 5 },
];

export const seedEventTypes: EventType[] = [
  {
    id: "e1",
    name: "יום הולדת מלכותי",
    short_description: "חגיגה שלמה בממלכה – משחק חופשי, מנחה, עוגה וכתר ליום ההולדת.",
    includes: "שעתיים וחצי במשחקייה\nמנחה צמוד והפעלה\nכתר ושרביט לחוגג/ת\nפיצה ושתייה לילדים\nשולחן מעוצב לעוגה",
    duration: "2.5 שעות",
    kids: "עד 25 ילדים",
    price_from: 1800,
    image_url: "",
    color: "magenta",
    active: true,
    sort_order: 1,
  },
  {
    id: "e2",
    name: "מסיבת גן וכיתה",
    short_description: "אירוע לקבוצות גן או כיתה, בבוקר או אחר הצהריים.",
    includes: "שעתיים במשחקייה\nפעילות מונחית\nכיבוד קל",
    duration: "2 שעות",
    kids: "20–40 ילדים",
    price_from: 2200,
    image_url: "",
    color: "blue",
    active: true,
    sort_order: 2,
  },
  {
    id: "e3",
    name: "אירוע משפחתי וחברה",
    short_description: "סגירת המקום לאירוע פרטי – בריתות, חנוכת בית או יום כיף לעובדים.",
    includes: "סגירת המשחקייה לאירוע\nהתאמת קייטרינג\nצוות מפעילים",
    duration: "בתיאום",
    kids: "בתיאום",
    price_from: null,
    image_url: "",
    color: "green",
    active: true,
    sort_order: 3,
  },
];

export const seedPages: Record<ContentPage["slug"], ContentPage> = {
  afterschool: {
    slug: "afterschool",
    title: "הצהרון של ממלכת הילדים",
    intro: "צהרון חם ושמח לילדי גן וכיתות א׳–ב׳, עם ארוחה חמה, הכנת שיעורים ומשחק במשחקייה.",
    body:
      "## סדר היום\n- 13:00 – איסוף וארוחת צהריים חמה\n- 14:00 – הכנת שיעורים ופעילות שקטה\n- 15:00 – חוגים ופעילות יצירה\n- 16:00 – משחק חופשי במשחקייה\n- 17:00 – פרי וארוחת ארבע, איסוף הורים\n\n## למי זה מתאים\nילדים בגילאי 3–8. קבוצות קטנות וצוות קבוע שמכיר כל ילד בשמו.",
    image_url: "",
    faq: [
      { q: "עד איזו שעה הצהרון פועל?", a: "עד 17:00, עם אפשרות להארכה עד 18:00 בתיאום." },
      { q: "האם יש הסעות?", a: "יש איסוף רגלי מבתי הספר הסמוכים. פרטים בטלפון." },
      { q: "איך נרשמים?", a: "ממלאים את טופס ההתעניינות בעמוד ונחזור אליכם." },
    ],
  },
  about: {
    slug: "about",
    title: "אודות ממלכת הילדים",
    intro: "משחקייה משפחתית שנבנתה מתוך אהבה לילדים – מקום בטוח, נקי ושמח.",
    body:
      "## הסיפור שלנו\nכאן יופיע הסיפור של המקום – מי הקים אותו, למה, ומה חשוב לכם.\n\n## בטיחות וניקיון\n- מתקנים שעוברים בדיקת בטיחות תקופתית\n- ניקוי וחיטוי יומי\n- צוות מוסמך בעזרה ראשונה\n\n## תקנון המקום\n- כניסה בגרביים בלבד\n- ילדים עד גיל 10\n- נוכחות מבוגר מלווה חובה",
    image_url: "",
    faq: [],
  },
};

export const seedMenuCategories: MenuCategory[] = [
  { id: "c1", name: "שתייה חמה", sort_order: 1 },
  { id: "c2", name: "שתייה קרה", sort_order: 2 },
  { id: "c3", name: "כריכים ומאפים", sort_order: 3 },
  { id: "c4", name: "לילדים", sort_order: 4 },
  { id: "c5", name: "מתוקים", sort_order: 5 },
];

export const seedMenuItems: MenuItem[] = [
  { id: "m1", category_id: "c1", name: "הפוך", description: "קטן / גדול", price: 12, image_url: "", tags: [], available: true, sort_order: 1 },
  { id: "m2", category_id: "c1", name: "שוקו חם", description: "עם קצפת", price: 12, image_url: "", tags: [], available: true, sort_order: 2 },
  { id: "m3", category_id: "c2", name: "לימונענע", description: "גרוס, טבעי", price: 14, image_url: "", tags: ["טבעוני"], available: true, sort_order: 1 },
  { id: "m4", category_id: "c2", name: "בקבוק מים", description: "", price: 6, image_url: "", tags: [], available: true, sort_order: 2 },
  { id: "m5", category_id: "c3", name: "טוסט גבינה", description: "לחם מחמצת, גבינה צהובה, ירקות בצד", price: 28, image_url: "", tags: [], available: true, sort_order: 1 },
  { id: "m6", category_id: "c3", name: "בורקס גבינה", description: "", price: 14, image_url: "", tags: [], available: true, sort_order: 2 },
  { id: "m7", category_id: "c4", name: "מגש ילדים", description: "שניצלונים, צ׳יפס וירקות", price: 32, image_url: "", tags: [], available: true, sort_order: 1 },
  { id: "m8", category_id: "c4", name: "פנקייקים", description: "3 יחידות עם סילאן", price: 22, image_url: "", tags: [], available: true, sort_order: 2 },
  { id: "m9", category_id: "c5", name: "גלידה", description: "כדור / שני כדורים", price: 10, image_url: "", tags: ["ללא גלוטן"], available: true, sort_order: 1 },
  { id: "m10", category_id: "c5", name: "עוגיית שוקולד צ׳יפס", description: "", price: 9, image_url: "", tags: [], available: true, sort_order: 2 },
];

export const seedPunchCardTypes: PunchCardType[] = [
  { id: "p1", name: "כרטיסייה 10 כניסות", entries: 10, price: 400, valid_months: 6, active: true, sort_order: 1 },
  { id: "p2", name: "כרטיסייה 20 כניסות", entries: 20, price: 720, valid_months: 12, active: true, sort_order: 2 },
];
