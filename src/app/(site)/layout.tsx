import Footer from "@/components/Footer";
import Header from "@/components/Header";
import WhatsAppFab from "@/components/WhatsAppFab";
import { getSettings } from "@/lib/data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings();
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:right-2 focus:z-[70] focus:rounded-full focus:bg-white focus:px-4 focus:py-2">
        דילוג לתוכן
      </a>
      {settings.announcement && (
        <div className="bg-sun px-4 py-2 text-center font-bold text-ink" role="note">{settings.announcement}</div>
      )}
      <Header />
      <main id="main" className="flex-1">{children}</main>
      <Footer />
      <WhatsAppFab number={settings.whatsapp_number} defaultMessage={settings.whatsapp_default_message} />
    </>
  );
}
