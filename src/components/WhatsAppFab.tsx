"use client";
import { usePathname } from "next/navigation";
import { whatsapp } from "@/lib/links";

const PAGE_MESSAGES: Record<string, string> = {
  "/events": "היי, אשמח לפרטים על אירוע / יום הולדת בממלכת הילדים",
  "/afterschool": "היי, אשמח לפרטים על הצהרון",
  "/punch-card": "היי, אשמח לפרטים על הכרטיסייה",
};

export default function WhatsAppFab({ number, defaultMessage }: { number: string; defaultMessage: string }) {
  const path = usePathname();
  const msg = Object.entries(PAGE_MESSAGES).find(([p]) => path.startsWith(p))?.[1] ?? defaultMessage;
  return (
    <a
      href={whatsapp(number, msg)}
      target="_blank"
      rel="noreferrer"
      aria-label="שליחת הודעה בוואטסאפ"
      className="fixed bottom-5 left-5 z-50 grid h-16 w-16 place-items-center rounded-full bg-[#25D366] text-white shadow-lg ring-4 ring-white transition hover:scale-105"
    >
      <svg viewBox="0 0 32 32" width="34" height="34" fill="currentColor" aria-hidden>
        <path d="M16.04 3C9.4 3 4 8.36 4 14.97c0 2.11.56 4.17 1.62 5.98L4 29l8.27-1.58a12.1 12.1 0 0 0 3.77.6C22.68 28.02 28 22.66 28 16.05 28 9.44 22.68 3 16.04 3Zm0 22.83c-1.2 0-2.38-.2-3.5-.6l-.25-.09-4.9.94.97-4.75-.16-.26a9.66 9.66 0 0 1-1.48-5.1c0-5.37 4.4-9.74 9.32-9.74 5.43 0 9.62 4.37 9.62 9.84 0 5.37-4.29 9.76-9.62 9.76Zm5.3-7.3c-.29-.15-1.72-.85-1.99-.95-.27-.1-.46-.15-.66.15-.19.29-.75.95-.92 1.14-.17.2-.34.22-.63.07-.29-.15-1.22-.45-2.33-1.43-.86-.77-1.44-1.71-1.61-2-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.5.15-.17.19-.29.29-.49.1-.2.05-.37-.02-.51-.07-.15-.66-1.58-.9-2.16-.24-.57-.48-.49-.66-.5h-.56c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.43 0 1.43 1.05 2.82 1.19 3.01.15.2 2.06 3.14 4.99 4.4.7.3 1.24.48 1.67.61.7.22 1.34.19 1.84.12.56-.08 1.72-.7 1.97-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.2-.56-.34Z" />
      </svg>
    </a>
  );
}
