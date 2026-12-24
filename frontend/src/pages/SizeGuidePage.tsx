import { usePageMeta } from "../lib/usePageMeta";
import { useSite } from "../lib/site";
import { whatsappUrl } from "../lib/whatsapp";
import PageHeader from "../components/ui/PageHeader";
import Reveal from "../components/ui/Reveal";
import { ButtonAnchor } from "../components/ui/Button";

const STEPS = [
  { n: "01", title: "Chest / bust", body: "Around the fullest part, tape level, not tight. Add 2–3 inches of ease for a comfortable kameez." },
  { n: "02", title: "Shoulder", body: "Across the back, from the edge of one shoulder to the other." },
  { n: "03", title: "Kameez length", body: "From the top of the shoulder down to where you want the hem — knee-length is the usual starting point." },
  { n: "04", title: "Sleeve", body: "From the shoulder edge to the wrist bone, arm slightly bent." },
  { n: "05", title: "Waist & hip", body: "Around the natural waist, and around the fullest part of the hips." },
  { n: "06", title: "Trouser / shalwar length", body: "From the waist down to the ankle bone." },
];

export default function SizeGuidePage() {
  const site = useSite();
  usePageMeta({ title: "Size & measurement guide", description: "How to measure for unstitched fabric and how much you need for a kameez, shalwar or trouser." });
  return (
    <div className="pb-8">
      <PageHeader bg="tape" crumbs={[{ label: "Size guide" }]} eyebrow="Unstitched, made to measure" title="Size & measurement guide" intro="Unstitched fabric is cut and stitched to you. Every piece lists how many metres it includes; here is what each suit includes — and what to measure for your tailor." />
      <div className="gutter space-y-16">
        <section>
          <Reveal><h2 className="font-display text-2xl md:text-3xl mb-6">How much fabric?</h2></Reveal>
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["Women's 3-piece", "Shirt 3 m · Trouser 2.5 m · Dupatta 2.5 m", "What our women's suits include — the exact metres are listed on each piece. If you're tall or want a longer kameez, send us your measurements and we'll tell you if it's enough."],
              ["Men's suit", "Full suit length 4.25 m", "One length for kameez and shalwar — the exact metres are listed on each piece. Not sure it's enough for your height? Ask us before ordering."],
              ["Ask us", "Not sure?", "Send your chest, length and height on WhatsApp — we'll confirm the metres before you order."],
            ].map(([t, m, b], i) => (
              <Reveal key={t} delay={i * 0.07} className="rounded-card border border-line p-5 md:p-6 bg-bone/40">
                <p className="eyebrow text-muted mb-2">{t}</p>
                <p className="font-display text-xl mb-2">{m}</p>
                <p className="text-sm text-muted text-pretty">{b}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section>
          <Reveal><h2 className="font-display text-2xl md:text-3xl mb-6">How to measure</h2></Reveal>
          <ol className="grid gap-x-10 gap-y-7 md:grid-cols-2">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} as="li" delay={(i % 2) * 0.06} className="flex gap-5">
                <span className="font-display text-3xl text-sand leading-none">{s.n}</span>
                <div>
                  <h3 className="font-medium mb-1">{s.title}</h3>
                  <p className="text-sm text-muted text-pretty">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
          <p className="text-sm text-muted mt-8">Unstitched fabric has no fixed sizes — your tailor's measurements are what count.</p>
        </section>

        <Reveal className="rounded-card bg-charcoal text-ivory p-7 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="font-display text-2xl md:text-3xl mb-1">Send us your measurements</p>
            <p className="text-ivory/70 text-[15px]">We'll confirm the fabric you need before you order.</p>
          </div>
          <ButtonAnchor href={whatsappUrl(site.whatsapp, "Assalam o Alaikum! I'd like help choosing how much fabric I need. My measurements are: ")} target="_blank" rel="noopener noreferrer" variant="whatsapp" size="lg">Ask on WhatsApp</ButtonAnchor>
        </Reveal>
      </div>
    </div>
  );
}
