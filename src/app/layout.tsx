import type { Metadata, Viewport } from "next";
import "@fontsource/rubik/400.css";
import "@fontsource/rubik/500.css";
import "@fontsource/rubik/700.css";
import "@fontsource/varela-round/400.css";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ממלכת הילדים – משחקייה, אירועים וצהרון", template: "%s | ממלכת הילדים" },
  description: "משחקייה לילדים, ימי הולדת ואירועים, צהרון וקפיטריה. שעות פעילות, ניווט ויצירת קשר.",
  icons: { icon: "/icon.png" },
};

export const viewport: Viewport = { themeColor: "#d6339a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="he" dir="rtl" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
