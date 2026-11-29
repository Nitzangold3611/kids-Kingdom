export const waze = (lat: number, lng: number) => `https://waze.com/ul?ll=${lat},${lng}&navigate=yes`;
export const gmaps = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const whatsapp = (number: string, text: string) =>
  `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
export const tel = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export const NAV = [
  { href: "/", label: "בית" },
  { href: "/events", label: "אירועים" },
  { href: "/afterschool", label: "צהרון" },
  { href: "/cafeteria", label: "קפיטריה" },
  { href: "/punch-card", label: "כרטיסייה" },
  { href: "/about", label: "אודותינו" },
  { href: "/contact", label: "צור קשר" },
];
