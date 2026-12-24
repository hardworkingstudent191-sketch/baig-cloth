import { MapPin, Clock, Phone, MessageCircle, Navigation } from "lucide-react";
import { usePageMeta } from "../lib/usePageMeta";
import { useJsonLd } from "../lib/useJsonLd";
import { useSite } from "../lib/site";
import { whatsappUrl, generalEnquiryMessage } from "../lib/whatsapp";
import PageHeader from "../components/ui/PageHeader";
import Reveal from "../components/ui/Reveal";
import Img from "../components/ui/Img";
import { images as media } from "../generated/media";
import { ButtonAnchor } from "../components/ui/Button";

export default function StorePage() {
  const site = useSite();
  const cityLc = site.city.trim().toLowerCase();
  // Street lines = every address line that is not just the city/province line.
  const streetLines = site.address.filter((l) => {
    const t = l.trim().toLowerCase();
    return t !== "" && !(cityLc && (t === cityLc || t.startsWith(cityLc + ",")));
  });
  const hasStreet = streetLines.length > 0;
  const hasPin = !!(site.map.lat && site.map.lng);
  const hasDirections = hasStreet || hasPin;
  const hasHours = site.hours.length > 0;
  const title = hasStreet ? "Visit the shop" : "Find us";
  const details = [hasStreet && "address", hasHours && "opening hours", hasDirections && "directions"].filter(Boolean).join(", ");
  usePageMeta({
    title,
    description: details
      ? `Baig Cloth in ${site.city} — ${details}. Or order from anywhere over WhatsApp.`
      : `Baig Cloth is a fabric shop in ${site.city}. Message us on WhatsApp for the shop location, or to order.`,
  });
  useJsonLd({
    "@context": "https://schema.org",
    "@type": "ClothingStore",
    name: "Baig Cloth",
    ...(site.whatsapp ? { telephone: `+${site.whatsapp}` } : {}),
    address: {
      "@type": "PostalAddress",
      ...(hasStreet ? { streetAddress: streetLines.join(", ") } : {}),
      addressLocality: site.city,
      addressCountry: "PK",
    },
    ...(hasPin ? { geo: { "@type": "GeoCoordinates", latitude: site.map.lat, longitude: site.map.lng } } : {}),
    url: window.location.origin,
  });
  const embed = hasPin ? `https://www.google.com/maps?q=${site.map.lat},${site.map.lng}&z=15&output=embed` : null;
  const photo = embed ? null : media["store-front"] ?? null;
  const addressLines = site.address.length ? site.address : [site.city];

  const location = (
    <Reveal delay={0.05}>
      <h2 className="eyebrow text-muted mb-3">{hasStreet ? "Address" : "Location"}</h2>
      <p className="flex gap-3 text-[17px] leading-relaxed"><MapPin size={20} className="shrink-0 mt-1" strokeWidth={1.5} /><span>{addressLines.map((l, i) => <span key={i} className="block">{l}</span>)}</span></p>
      {site.map.url && hasDirections && (
        <ButtonAnchor href={site.map.url} target="_blank" rel="noopener noreferrer" variant="secondary" className="mt-4"><Navigation size={16} /> Get directions</ButtonAnchor>
      )}
    </Reveal>
  );
  const talk = (
    <Reveal delay={0.15}>
      <h2 className="eyebrow text-muted mb-3">Talk to us</h2>
      <div className="flex flex-wrap gap-3">
        <ButtonAnchor href={whatsappUrl(site.whatsapp, generalEnquiryMessage())} target="_blank" rel="noopener noreferrer" variant="whatsapp"><MessageCircle size={18} /> WhatsApp</ButtonAnchor>
        {site.phone_display && <ButtonAnchor href={`tel:+${site.whatsapp}`} variant="secondary"><Phone size={18} /> {site.phone_display}</ButtonAnchor>}
      </div>
    </Reveal>
  );

  return (
    <div className="pb-8">
      <PageHeader bg="rings"
        crumbs={[{ label: "Store" }]}
        eyebrow={site.city}
        title={title}
        intro={hasStreet ? "Come and feel the fabric, or order from anywhere over WhatsApp." : `We're in ${site.city}. Message us on WhatsApp for the shop location, or order from anywhere over WhatsApp.`}
      />
      <div className="gutter grid gap-10 lg:grid-cols-12">
        {embed && (
          <Reveal className="lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:min-h-[520px] overflow-hidden rounded-card bg-bone">
            <iframe title="Map" src={embed} className="h-full w-full border-0 grayscale-[0.3] contrast-[1.05]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
          </Reveal>
        )}
        {photo && (
          <Reveal className="lg:col-span-7 aspect-[4/3] lg:aspect-auto lg:min-h-[520px] overflow-hidden rounded-card bg-bone">
            <Img src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 1024px) 58vw, 100vw" alt={photo.alt} loading="lazy" decoding="async" className="h-full w-full object-cover" />
          </Reveal>
        )}
        <div className={embed || photo ? "lg:col-span-5 space-y-8 lg:self-center" : "lg:col-span-12 max-w-xl space-y-8"}>
          {!hasStreet && talk}
          {location}
          {hasHours && (
            <Reveal delay={0.1}>
              <h2 className="eyebrow text-muted mb-3">Opening hours</h2>
              <ul className="space-y-1.5">
                {site.hours.map((h, i) => (
                  <li key={i} className="flex gap-3 text-[16px]"><Clock size={20} className="shrink-0 mt-0.5" strokeWidth={1.5} />{h.hours ? <span><span className="text-muted">{h.days}</span> · {h.hours}</span> : <span>{h.days}</span>}</li>
                ))}
              </ul>
            </Reveal>
          )}
          {hasStreet && talk}
        </div>
      </div>
    </div>
  );
}
