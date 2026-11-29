export type Settings = {
  business_name: string;
  tagline: string;
  address: string;
  lat: number;
  lng: number;
  parking_note: string;
  phone: string;
  email: string;
  whatsapp_number: string; // international format without +, e.g. 972501234567
  whatsapp_default_message: string;
  facebook_url: string;
  instagram_url: string;
  announcement: string; // empty = hidden
  entry_price_note: string;
};

export type OpeningHour = {
  id: string;
  day: number; // 0 = Sunday ... 6 = Saturday
  open_time: string | null; // "09:00"
  close_time: string | null;
  open_time_2: string | null; // optional second shift
  close_time_2: string | null;
  note: string;
};

export type SpecialHour = {
  id: string;
  date: string; // YYYY-MM-DD
  label: string; // e.g. "ערב חג"
  closed: boolean;
  open_time: string | null;
  close_time: string | null;
};

export type ContactTopic = {
  id: string;
  name: string;
  recipient_email: string;
  active: boolean;
  sort_order: number;
};

export type EventType = {
  id: string;
  name: string;
  short_description: string;
  includes: string; // one item per line
  duration: string;
  kids: string;
  price_from: number | null;
  image_url: string;
  color: string;
  active: boolean;
  sort_order: number;
};

export type ContentPage = {
  slug: "afterschool" | "about";
  title: string;
  intro: string;
  body: string; // simple markdown-ish: paragraphs, "## " headings, "- " bullets
  image_url: string;
  faq: { q: string; a: string }[];
};

export type MenuCategory = {
  id: string;
  name: string;
  sort_order: number;
};

export type MenuItem = {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  tags: string[];
  available: boolean;
  sort_order: number;
};

export type PunchCardType = {
  id: string;
  name: string;
  entries: number;
  price: number;
  valid_months: number;
  active: boolean;
  sort_order: number;
};

export type Inquiry = {
  id: string;
  created_at: string;
  topic_id: string | null;
  topic_name: string;
  name: string;
  phone: string;
  email: string;
  message: string;
  event_type: string | null;
  event_date: string | null;
  kids_count: number | null;
  child_age: string | null;
  status: "new" | "in_progress" | "closed";
  internal_note: string;
};
