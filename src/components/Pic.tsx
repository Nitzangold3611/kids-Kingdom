/* eslint-disable @next/next/no-img-element */
import { Crown } from "lucide-react";

const GRADS: Record<string, string> = {
  magenta: "from-magenta to-tangerine",
  blue: "from-sky to-grass",
  green: "from-grass to-sun",
  red: "from-cherry to-sun",
  yellow: "from-sun to-tangerine",
  orange: "from-tangerine to-magenta",
};

/** Image with a colourful placeholder when no picture has been uploaded yet. */
export default function Pic({ src, alt, color = "magenta", className = "" }: { src?: string; alt: string; color?: string; className?: string }) {
  if (src) return <img src={src} alt={alt} loading="lazy" className={`object-cover ${className}`} />;
  return (
    <div role="img" aria-label={alt} className={`grid place-items-center bg-gradient-to-br ${GRADS[color] ?? GRADS.magenta} ${className}`}>
      <Crown className="h-1/3 w-1/3 text-white/70" strokeWidth={1.5} />
    </div>
  );
}
