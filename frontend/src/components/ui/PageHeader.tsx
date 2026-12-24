import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { RevealLines } from "./Reveal";
import type { CSSProperties } from "react";
import SectionBg, { type BgKind } from "./SectionBg";

export interface Crumb {
  to?: string;
  label: string;
}

/**
 * Title band for inner pages: breadcrumbs, eyebrow, serif H1 with a line reveal, optional intro,
 * over a moving backdrop chosen to suit the page (see SectionBg).
 */
export default function PageHeader({ crumbs, eyebrow, title, intro, meta, bg = "weave", className = "" }: { crumbs?: Crumb[]; eyebrow?: string; title: string; intro?: string; meta?: string; bg?: BgKind; className?: string }) {
  return (
    <header className={`relative isolate mb-6 overflow-hidden border-b border-line bg-bone/50 md:mb-10 ${className}`}>
      <SectionBg kind={bg} />
      <div className="gutter pt-6 pb-8 md:pt-10 md:pb-12">
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-muted">
            <li><Link to="/" className="hover:text-charcoal">Home</Link></li>
            {crumbs.map((c, i) => (
              <li key={i} className="flex items-center gap-1">
                <ChevronRight size={12} />
                {c.to ? <Link to={c.to} className="hover:text-charcoal">{c.label}</Link> : <span className="text-charcoal">{c.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
      )}
      {eyebrow && <p className="eyebrow text-gold mb-2.5 flex items-center gap-3"><span className="h-px w-6 bg-gold/60" aria-hidden="true" />{eyebrow}</p>}
      <h1 className="font-display t-display text-balance">
        <RevealLines lines={[title]} />
      </h1>
      {(intro || meta) && (
        <div style={{ "--d": "0.2s" } as CSSProperties} className="rise mt-3 md:mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          {intro && <p className="text-[15px] md:text-base text-muted max-w-xl text-pretty">{intro}</p>}
          {meta && <p className="text-sm text-muted">{meta}</p>}
        </div>
      )}
      </div>
    </header>
  );
}
