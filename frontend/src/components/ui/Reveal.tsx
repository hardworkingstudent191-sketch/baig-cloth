import { type CSSProperties, type ReactNode } from "react";

/**
 * Scroll reveal done in CSS (see .reveal in index.css): where the browser
 * supports scroll-driven animations the element rises in as it enters the
 * viewport; everywhere else it is simply visible. Content is never left
 * hidden waiting on a script.
 */
export default function Reveal({
  children,
  className = "",
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "section" | "li" | "article" | "span" | "header" | "p";
  once?: boolean;
  amount?: number;
}) {
  const Tag = as;
  return <Tag className={`reveal ${className}`}>{children}</Tag>;
}

/** Line-by-line headline: each line fades up in turn on mount (CSS .rise), with no clip mask. */
export function RevealLines({ lines, className = "", delay = 0, lineClassName = "" }: { lines: string[]; className?: string; delay?: number; lineClassName?: string }) {
  return (
    <span className={`block ${className}`}>
      {lines.map((line, i) => (
        <span key={i} className={`block rise ${lineClassName}`} style={{ "--d": `${delay + i * 0.09}s` } as CSSProperties}>
          {line}
        </span>
      ))}
    </span>
  );
}
