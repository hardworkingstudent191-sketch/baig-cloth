import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Heart, Menu, Search, ShoppingBag } from "lucide-react";
import { useShop, selectBagCount } from "../../lib/store";
import { api } from "../../lib/api";
import { useFetch } from "../../lib/useFetch";
import { slugify } from "../../lib/format";
import Logo from "../ui/Logo";

const NAV = [
  { to: "/women", label: "Women" },
  { to: "/men", label: "Men" },
  { to: "/collections", label: "Collections" },
  { to: "/new", label: "New In" },
  { to: "/sale", label: "Sale" },
  { to: "/lookbook", label: "Lookbook" },
];

/**
 * Over a hero the header starts transparent with light text and turns solid
 * ivory (with a hairline) once the page scrolls; everywhere else it's solid
 * from the start. Sticky, 64 px on phones, 76 px from md.
 */
export default function Header({ transparent }: { transparent: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const setMenuOpen = useShop((s) => s.setMenuOpen);
  const setBagOpen = useShop((s) => s.setBagOpen);
  const bagCount = useShop(selectBagCount);
  const wishlistCount = useShop((s) => s.wishlist.length);
  const [searchOpen, setSearchOpen] = useSearchOpen();
  const { data: categories } = useFetch((signal) => api.categories(undefined, signal), "nav-categories");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = !transparent || scrolled;

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,color,box-shadow] duration-500 ${
        solid ? "bg-ivory text-charcoal shadow-[0_1px_0_0_var(--color-line)]" : "bg-transparent text-ivory"
      }`}
      style={{ height: "var(--header-h)" }}
    >
      <div className="gutter h-full flex items-center justify-between gap-4">
        {/* Left: menu (mobile) / nav (desktop) */}
        <div className="flex items-center gap-2 lg:gap-8 flex-1">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            className="lg:hidden -ml-2.5 grid h-11 w-11 place-items-center rounded-full active:scale-95 transition-transform"
            aria-label="Open menu"
          >
            <Menu size={22} strokeWidth={1.6} />
          </button>
          <nav className="hidden lg:flex items-center gap-7" aria-label="Primary">
            {NAV.map((n) => {
              const gender = n.to === "/women" ? "women" : n.to === "/men" ? "men" : null;
              const cats = gender ? (categories ?? []).filter((c) => c.gender === gender && (c.count ?? 1) > 0).sort((a, b) => a.sort_order - b.sort_order) : [];
              return (
                <div
                  key={n.to}
                  className="group/nav relative"
                  onClick={(e) => {
                    // Pointer clicks only (detail > 0): drop focus so :focus-within stops holding the panel open.
                    if (e.detail > 0 && (e.target as HTMLElement).closest("a")) (document.activeElement as HTMLElement | null)?.blur();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") (document.activeElement as HTMLElement | null)?.blur();
                  }}
                >
                  <NavLink
                    to={n.to}
                    className={({ isActive }) =>
                      `eyebrow whitespace-nowrap relative block py-2 transition-opacity hover:opacity-70 after:absolute after:left-0 after:-bottom-0.5 after:h-px after:bg-current after:transition-[width] after:duration-500 after:[transition-timing-function:var(--ease-out-expo)] ${
                        isActive ? "after:w-full" : "after:w-0 hover:after:w-full"
                      }`
                    }
                  >
                    {n.label}
                  </NavLink>
                  {cats.length > 0 && (
                    <div className="invisible absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 opacity-0 transition-[opacity,visibility] duration-200 group-hover/nav:visible group-hover/nav:opacity-100 group-focus-within/nav:visible group-focus-within/nav:opacity-100">
                      <ul className="min-w-[200px] border border-line bg-ivory py-3 text-charcoal shadow-soft">
                        <li><Link to={n.to} className="block px-5 py-2 text-sm font-medium hover:bg-bone">All {n.label.toLowerCase()}</Link></li>
                        {cats.map((c) => (
                          <li key={c.id}><Link to={`${n.to}/${slugify(c.name)}`} className="block px-5 py-2 text-sm hover:bg-bone">{c.name}</Link></li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>

        {/* Centre: wordmark */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label="Baig Cloth — home">
          <Logo className="h-7 w-auto md:h-8" />
          <span className="font-display text-[1.35rem] md:text-2xl leading-none tracking-tight">Baig Cloth</span>
        </Link>

        {/* Right: actions */}
        <div className="flex items-center justify-end gap-0 md:gap-1 flex-1">
          <button type="button" onClick={() => setSearchOpen(!searchOpen)} className="grid h-11 w-11 place-items-center rounded-full hover:opacity-70 transition-opacity" aria-label="Search">
            <Search size={21} strokeWidth={1.6} />
          </button>
          <Link to="/saved" className="hidden md:grid relative h-11 w-11 place-items-center rounded-full hover:opacity-70 transition-opacity" aria-label={`Saved pieces (${wishlistCount})`}>
            <Heart size={21} strokeWidth={1.6} />
            {wishlistCount > 0 && <Count n={wishlistCount} />}
          </Link>
          <button type="button" onClick={() => setBagOpen(true)} className="relative -mr-2.5 grid h-11 w-11 place-items-center rounded-full hover:opacity-70 transition-opacity" aria-label={`Bag (${bagCount})`}>
            <ShoppingBag size={21} strokeWidth={1.6} />
            {bagCount > 0 && <Count n={bagCount} />}
          </button>
        </div>
      </div>
      <span aria-hidden="true" className="scroll-progress pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gold" />
    </header>
  );
}

function Count({ n }: { n: number }) {
  return (
    <span className="absolute top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-navy text-ivory text-[11px] font-medium leading-[18px] text-center">
      {n > 99 ? "99+" : n}
    </span>
  );
}

/** Search overlay open state lives on the store so the overlay and the header agree. */
export function useSearchOpen(): [boolean, (open: boolean) => void] {
  const open = useShop((s) => s.searchOpen);
  const set = useShop((s) => s.setSearchOpen);
  return [open, set];
}
