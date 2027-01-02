import Link from "next/link";
import type { Metadata } from "next";
import PropertyBrowser from "./property-browser";

export const metadata: Metadata = {
  alternates: { canonical: "https://stayconnecthousing.fr/" },
  openGraph: { url: "https://stayconnecthousing.fr/", title: "Stay Connect | Student housing search demo in France", description: "Explore fictional student accommodation in Paris and Île-de-France.", siteName: "Stay Connect", type: "website" },
};

export default function Home() {
  return (
    <main id="top" className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5">
          <a href="#top" className="flex items-center gap-3">
            <span className="brand-mark" aria-hidden="true"><span /></span>
            <span className="text-xl font-extrabold text-navy sm:text-2xl">Stay<span className="text-[#466b58]">Connect</span></span>
          </a>
          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-navy md:flex">
            <a href="#sample-homes">Explore demo</a><a href="#about">About the project</a><Link href="/legal">Privacy &amp; legal</Link>
          </nav>
          <a className="rounded-xl bg-navy px-4 py-3 text-xs font-semibold text-white sm:text-sm" href="#sample-homes">Try the demo</a>
        </div>
        <nav aria-label="Mobile navigation" className="flex items-center gap-3 overflow-x-auto border-t border-slate-100 px-4 py-2 text-sm font-medium text-navy md:hidden">
          <a className="shrink-0 rounded-lg px-3 py-2" href="#sample-homes">Explore demo</a><a className="shrink-0 rounded-lg px-3 py-2" href="#about">About</a><Link className="shrink-0 rounded-lg px-3 py-2" href="/legal">Privacy &amp; legal</Link>
        </nav>
      </header>
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-12 sm:py-20 lg:grid-cols-2">
        <div>
          <p className="mb-5 text-sm font-semibold text-[#466b58]">Independent student project · Public demonstration</p>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl md:text-6xl">Your new home.<br/>Your new beginning.<br/><span className="text-[#466b58]">In France.</span></h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">Explore a prototype designed to make it easier for students to discover accommodation in Paris and Île-de-France.</p>
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700">This version uses fictional listings only. No real rentals, account registration, agent contact or payments are available.</div>
          <a className="mt-8 inline-block rounded-xl bg-coral px-7 py-4 font-bold text-navy" href="#sample-homes">Explore sample homes</a>
        </div>
        <div className="relative min-h-[280px] overflow-hidden rounded-3xl bg-slate-200 shadow-xl sm:min-h-[460px]">
          {/* Native responsive image for static hosting. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="absolute inset-0 h-full w-full object-cover" alt="Illustrative furnished apartment interior" width={1200} height={800} fetchPriority="high" decoding="async" src="https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85" srcSet={[480,768,1200].map(w=>"https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w="+w+"&q=85 "+w+"w").join(", ")} sizes="(min-width: 1280px) 600px, (min-width: 1024px) 50vw, calc(100vw - 48px)" />
        </div>
      </section>
      <PropertyBrowser />
      <section id="about" className="mx-auto max-w-5xl px-6 py-16">
        <h2 className="text-3xl font-bold text-navy">About Stay Connect</h2>
        <p className="mt-4 max-w-3xl leading-7 text-slate-600">Stay Connect is an independent student project exploring a simpler way to compare accommodation information. Students can try the example filters and save sample listings temporarily within the demo. The full account, agent and administrator workflows remain in development and private testing.</p>
        <p className="mt-4 max-w-3xl leading-7 text-slate-600">Public rental services will only be introduced after the applicable legal and privacy requirements are resolved. Stay Connect is not accepting payments or arranging rentals in this demonstration.</p>
      </section>
      <footer className="bg-white px-6 py-8 text-center text-sm text-slate-500">
        <div className="mb-3 flex flex-wrap justify-center gap-5"><Link href="/legal" className="font-semibold underline">Privacy &amp; legal information</Link><a href="mailto:support@stayconnecthousing.fr" className="font-semibold underline">Contact support</a></div>
        © 2027 Stay Connect. Independent student project.
      </footer>
    </main>
  );
}
