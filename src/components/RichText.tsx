import { Fragment } from "react";

/** Renders the admin's simple text format: "## heading", "- bullet", blank line = new paragraph. */
export default function RichText({ text }: { text: string }) {
  const blocks = text.trim().split(/\n\s*\n/);
  return (
    <div className="space-y-4 text-lg leading-relaxed">
      {blocks.map((block, i) => {
        const lines = block.split("\n");
        return (
          <Fragment key={i}>
            {lines.map((line, j) => {
              if (line.startsWith("## ")) return <h2 key={j} className="pt-2 text-2xl font-bold text-magenta">{line.slice(3)}</h2>;
              return null;
            })}
            {lines.some((l) => l.startsWith("- ")) && (
              <ul className="space-y-2">
                {lines.filter((l) => l.startsWith("- ")).map((l, j) => (
                  <li key={j} className="flex gap-3"><span className="mt-2.5 h-2.5 w-2.5 shrink-0 rounded-full bg-sun ring-2 ring-tangerine" aria-hidden />{l.slice(2)}</li>
                ))}
              </ul>
            )}
            {lines.filter((l) => l && !l.startsWith("## ") && !l.startsWith("- ")).length > 0 && (
              <p>{lines.filter((l) => l && !l.startsWith("## ") && !l.startsWith("- ")).join(" ")}</p>
            )}
          </Fragment>
        );
      })}
    </div>
  );
}
