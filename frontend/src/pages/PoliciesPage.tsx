import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus } from "lucide-react";
import { usePageMeta } from "../lib/usePageMeta";
import { useJsonLd } from "../lib/useJsonLd";
import { useSite } from "../lib/site";
import { EASE } from "../lib/motion";
import PageHeader from "../components/ui/PageHeader";
import Reveal from "../components/ui/Reveal";

export const FAQS = [
  { q: "Do I need to create an account to order?", a: "No. There's no account, cart or checkout — browse the collection, add pieces to your bag if you like, and send them to us on WhatsApp. We take it from there in the chat." },
  { q: "How do I pay?", a: "Payment is arranged in the WhatsApp chat once your order is confirmed — we'll tell you the options available for your order." },
  { q: "Where do you deliver?", a: "Tell us your city on WhatsApp. Whether we can deliver to you, how long it takes and what it costs are all confirmed with you before the order is placed." },
  { q: "How much fabric do I need?", a: "Every piece lists what's included — for example Shirt 3 m, Trouser 2.5 m, Dupatta 2.5 m. If you're unsure, our size & measurement guide explains it, or ask us on WhatsApp with your measurements." },
  { q: "What happens when a sale ends?", a: "Once a sale's end date passes, the piece goes back to its regular price automatically. The price on the product page is always the current one." },
  { q: "What if something I want is out of stock?", a: "It's marked sold out on its page and can't be ordered until it's back. Message us on WhatsApp and we'll tell you when it returns." },
  { q: "Can I exchange or return unstitched fabric?", a: "Exchange and return terms are confirmed with you on WhatsApp before you order, so please ask in the chat. If a piece arrives damaged or isn't what was confirmed, message us on WhatsApp with a photo as soon as you receive it." },
];

export function Faq({ items = FAQS }: { items?: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((f, i) => {
        const isOpen = open === i;
        return (
          <li key={f.q}>
            <button type="button" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen} className="w-full flex items-center justify-between gap-4 py-4 md:py-5 text-left">
              <span className="text-[15px] md:text-base">{f.q}</span>
              <motion.span animate={{ rotate: isOpen ? 45 : 0 }} transition={{ duration: 0.3 }} className="shrink-0 text-muted"><Plus size={18} /></motion.span>
            </button>
            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: EASE.outQuart }} className="overflow-hidden">
                  <p className="pb-5 text-[15px] text-muted leading-relaxed max-w-2xl text-pretty">{f.a}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        );
      })}
    </ul>
  );
}

export default function PoliciesPage() {
  const site = useSite();
  usePageMeta({ title: "Ordering, delivery & returns", description: "How ordering, payment, delivery, exchanges and returns work at Baig Cloth." });
  useJsonLd({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) });

  const sections = [
    { title: "Ordering", body: "Browse, add what you like to your bag, and send it to us on WhatsApp — or just message us about a single piece. We confirm availability, help with sizing if needed, and take the order in the chat. No account, no checkout." },
    { title: "Payment", body: "Payment is arranged on WhatsApp once your order is confirmed. We'll tell you which options are available for your order before you pay anything." },
    { title: "Delivery", body: site.delivery_note || "Delivery, charges and timing depend on your location and are confirmed with you on WhatsApp before you order." },
    { title: "Exchanges & returns", body: "Exchange and return terms are confirmed with you on WhatsApp before you order — please ask in the chat if you're unsure. If a piece arrives damaged or doesn't match what was confirmed, message us on WhatsApp with a photo as soon as you receive it." },
  ];

  return (
    <div className="pb-8">
      <PageHeader bg="stitch" crumbs={[{ label: "Policies" }]} eyebrow="The basics" title="Ordering, delivery & returns" intro="Everything to know before you order — in plain words." />
      <div className="gutter grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-10">
          {sections.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.05} as="section">
              <h2 className="font-display text-2xl mb-2">{s.title}</h2>
              <p className="text-[15px] md:text-base text-muted leading-relaxed text-pretty">{s.body}</p>
            </Reveal>
          ))}
        </div>
        <div className="lg:col-span-5">
          <Reveal>
            <h2 className="font-display text-2xl mb-4">Questions people ask</h2>
            <Faq />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
