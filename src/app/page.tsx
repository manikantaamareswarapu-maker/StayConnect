export default function Home() {
  return (
    <main className="min-h-screen bg-background">

      <header className="sticky top-0 z-50 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <a href="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-navy px-3 py-2 text-2xl text-white">
              ⌂
            </div>
            <span className="text-2xl font-extrabold text-navy">
              Stay<span className="text-sage">Connect</span>
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-medium text-navy md:flex">
            <a href="#homes">Find a Home</a>
            <a href="#how-it-works">How It Works</a>
            <a href="#agents">For Agents</a>
          </nav>

          <a href="#agents"
            className="rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white hover:opacity-90">
            List a Property
          </a>

        </div>
      </header>

      <section className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-20 lg:grid-cols-2">

        <div>
          <p className="mb-5 text-sm font-semibold tracking-widest text-navy">
            PARIS & ÎLE-DE-FRANCE
          </p>

          <h1 className="text-5xl font-extrabold leading-tight tracking-tight text-navy md:text-6xl">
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
          className="min-h-[460px] rounded-3xl bg-slate-200 bg-cover bg-center shadow-xl"
          role="img"
          aria-label="Illustrative furnished apartment interior"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=85')",
          }}
        />

      </section>

      <section id="homes" className="bg-white px-6 py-16 text-center">
        <h2 className="text-3xl font-bold text-navy">
          Find your next home
        </h2>
        <p className="mt-3 text-slate-600">
          Explore studios, shared apartments and student residences.
        </p>
      </section>

      <section id="how-it-works" className="px-6 py-16 text-center">
        <h2 className="text-3xl font-bold text-navy">
          How StayConnect Works
        </h2>
        <p className="mt-3 text-slate-600">
          Discover a property, contact the agent and arrange your viewing.
        </p>
      </section>

      <section id="agents" className="bg-navy px-6 py-16 text-center text-white">
        <h2 className="text-3xl font-bold">
          Connect with international students
        </h2>
        <p className="mt-3 text-slate-200">
          A dedicated platform for authorized property agents.
        </p>
      </section>

      <footer className="bg-white px-6 py-8 text-center text-sm text-slate-500">
        © 2026 StayConnect. All rights reserved.
      </footer>

    </main>
  );
}
