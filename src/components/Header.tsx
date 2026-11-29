import Image from "next/image";
import Link from "next/link";
import { NAV } from "@/lib/links";
import MobileMenu from "./MobileMenu";
import NavLinks from "./NavLinks";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur shadow-sm">
      <div className="rainbow-bar h-1.5" />
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-2">
        <Link href="/" aria-label="ממלכת הילדים – דף הבית" className="shrink-0">
          <Image src="/logo-transparent.png" alt="ממלכת הילדים" width={719} height={267} priority className="h-14 w-auto md:h-16" />
        </Link>
        <nav aria-label="ניווט ראשי" className="hidden lg:block">
          <NavLinks items={NAV} />
        </nav>
        <MobileMenu items={NAV} />
      </div>
    </header>
  );
}
