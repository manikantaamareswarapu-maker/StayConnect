import Link from "next/link";
import AccountPanel from "./account-panel";
import LiveHomes from "./live-homes";
import PropertyBrowser from "./property-browser";
import AgentImport from "./agent-import";

export default function Home() {
  return (
    <main id="top" className="min-h-screen bg-background">

      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <a href="#top" className="flex items-center gap-3">
            <span className="brand-mark" aria-hidden="true"><span /></span>
            <span className="text-xl font-extrabold text-navy sm:text-2xl">
              Stay<span className="text-[#466b58]">Connect</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium text-navy md:flex">
            <a href="#homes">Find a Home</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#agents">For Agents</a>
            <a href="/student">Saved homes</a>
            <a href="#account">My account</a>
          </nav>

          <Link href="/account"
            className="rounded-xl bg-navy px-3 py-3 text-xs sm:px-5 sm:text-sm font-semibold text-white hover:opacity-90">
            Sign in / Join
          </Link>

        </div>
        <nav aria-label="Mobile navigation" className="flex items-center gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 text-sm font-medium text-navy md:hidden">
          <a className="shrink-0 rounded-lg px-3 py-2 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2" href="#homes">Find a home</a>
          <a className="shrink-0 rounded-lg px-3 py-2 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2" href="#how-it-works">How it works</a>
          <a className="shrink-0 rounded-lg px-3 py-2 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2" href="#agents">For agents</a>
          <Link className="shrink-0 rounded-lg px-3 py-2 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2" href="/student">Saved homes</Link>
        </nav>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-12 sm:py-20 lg:grid-cols-2">

        <div>
          <p className="mb-5 text-sm font-semibold tracking-widest text-navy">
            PARIS & ÎLE-DE-FRANCE
          </p>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl md:text-6xl">
            Your new home.
            <br />
            Your new beginning.
            <br />
            <span className="text-sage">In France.</span>
          </h1>

          <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600">
            Find student-friendly accommodation and connect directly
            with local property agents across Paris and Île-de-France.
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <a href="#homes"
              className="rounded-xl bg-coral px-7 py-4 font-bold text-navy transition hover:opacity-90">
              Explore Homes
            </a>

            <a href="#agents"
              className="rounded-xl border border-navy px-7 py-4 font-bold text-navy hover:bg-slate-100">
              Join as an Agent
            </a>
          </div>

          <p className="mt-8 text-sm font-medium text-slate-600">
            Free platform access · Direct agent contact
          </p>
        </div>

        <div
          className="min-h-[300px] sm:min-h-[460px] rounded-3xl bg-slate-200 bg-cover bg-center shadow-xl"
          role="img"
          aria-label="Illustrative furnished apartment interior"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85')",
          }}
        />

      </section>

      <LiveHomes />
      <PropertyBrowser />

      <section id="how-it-works" className="px-6 py-16 text-center">
        <h2 className="text-3xl font-bold text-navy">
          How StayConnect Works
        </h2>
        <div className="mx-auto mt-8 grid max-w-5xl gap-4 text-left md:grid-cols-3">{[["Browse homes","Compare rent, location and housing type without an account."],["Contact an agent","Contact details will appear on approved live listings."],["Arrange your viewing","Confirm costs and availability directly with the authorized agent."]].map(([title,copy],i)=><article key={title} className="rounded-2xl border border-slate-200 bg-white p-6"><span className="text-sm font-bold text-[#466b58]">0{i+1}</span><h3 className="mt-3 text-xl font-bold text-navy">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p></article>)}</div>
      </section>

      <AccountPanel />
      <AgentImport />

      <footer className="bg-white px-6 py-8 text-center text-sm text-slate-500">
        <div className="mb-3 flex flex-wrap justify-center gap-5"><Link href="/help" className="font-semibold underline">Safety &amp; pilot information</Link><Link href="/legal" className="font-semibold underline">Pilot terms &amp; privacy</Link><Link href="/account" className="font-semibold underline">My account</Link><Link href="/student" className="font-semibold underline">Student dashboard</Link><a href="mailto:support@stayconnecthousing.fr" className="font-semibold underline">Contact support</a></div>
        © 2027 Stay Connect. Pilot build.
      </footer>

    </main>
  );
}
