import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Reveal from "./Reveal";

/** Eyebrow + serif title (+ optional "See all" link) — the rhythm every section shares. */
export default function SectionHeading({
  eyebrow,
  title,
  accent,
  link,
  linkLabel = "See all",
  align = "left",
  className = "",
}: {
  eyebrow?: string;
  title: string;
  /** Trailing words set in the display italic, e.g. title "Featured" + accent "pieces". */
  accent?: string;
  link?: string;
  linkLabel?: string;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <Reveal className={`flex items-end justify-between gap-6 mb-6 md:mb-10 ${align === "center" ? "text-center flex-col items-center" : ""} ${className}`}>
      <div>
        {eyebrow && <p className={`eyebrow text-gold mb-2 flex items-center gap-3 ${align === "center" ? "justify-center" : ""}`}><span className="h-px w-6 bg-gold/60" aria-hidden="true" />{eyebrow}</p>}
        <h2 className="font-display t-title text-balance">{title}{accent && <> <em>{accent}</em></>}</h2>
      </div>
      {link && (
        <Link to={link} className="group hidden sm:inline-flex items-center gap-1.5 text-sm font-medium shrink-0 pb-1">
          {linkLabel}
          <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  );
}
