"use client";

import { useState } from "react";

const homes = [
  { id: 1, title: "Bright furnished studio", location: "Paris 13", type: "Studio", rent: 850, size: 22, image: "1522708323590-d24dbb6b0267" },
  { id: 2, title: "Modern shared apartment", location: "Nanterre", type: "Shared room", rent: 550, size: 18, image: "1502672260266-1c1ef2d93688" },
  { id: 3, title: "Cozy student residence", location: "Cergy", type: "Student residence", rent: 620, size: 20, image: "1560448204-e02f11c3d0e2" },
  { id: 4, title: "Spacious one-bedroom", location: "La Défense", type: "Apartment", rent: 1100, size: 35, image: "1484154218962-a197022b5858" },
  { id: 5, title: "Comfortable shared room", location: "Saint-Denis", type: "Shared room", rent: 490, size: 15, image: "1505691938895-1758d7feb511" },
  { id: 6, title: "Furnished campus studio", location: "Paris-Saclay", type: "Studio", rent: 700, size: 24, image: "1493809842364-78817add7ffb" },
];

export default function PropertyBrowser() {
  const [location, setLocation] = useState("");
  const [type, setType] = useState("");
  const [budget, setBudget] = useState(1500);
  const [sort, setSort] = useState("recommended");
  const [saved, setSaved] = useState<number[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const filtered = homes.filter(h => (!location || h.location === location) && (!type || h.type === type) && h.rent <= budget && (!savedOnly || saved.includes(h.id)));
  if (sort === "low") filtered.sort((a,b) => a.rent-b.rent);
  if (sort === "high") filtered.sort((a,b) => b.rent-a.rent);
  const reset = () => { setLocation(""); setType(""); setBudget(1500); setSort("recommended"); setSavedOnly(false); };

  return <section id="sample-homes" className="bg-white px-5 py-16 sm:px-8 lg:py-20">
    <div className="mx-auto max-w-7xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h2 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">Try the sample property search</h2><p className="mt-2 text-slate-600">Explore six illustrative listings. These are not available rentals.</p></div>
        <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(!savedOnly)} className={"rounded-full border px-4 py-2 font-semibold "+(savedOnly?"bg-navy text-white":"border-slate-200 text-navy")}>Saved homes ({saved.length})</button>
      </div>
      <div className="my-8 grid gap-4 rounded-2xl border border-slate-200 bg-background p-5 sm:grid-cols-2 lg:grid-cols-4">
        <label className="field-label">Location<select value={location} onChange={e=>setLocation(e.target.value)}><option value="">All areas</option>{[...new Set(homes.map(h=>h.location))].map(l=><option key={l}>{l}</option>)}</select></label>
        <label className="field-label">Housing type<select value={type} onChange={e=>setType(e.target.value)}><option value="">All types</option>{[...new Set(homes.map(h=>h.type))].map(t=><option key={t}>{t}</option>)}</select></label>
        <label className="field-label">Max rent: €{budget}<input type="range" min={300} max={1500} step={50} value={budget} onChange={e=>setBudget(Number(e.target.value))} className="mt-5 w-full accent-[#c25c42]"/></label>
        <label className="field-label">Sort by<select value={sort} onChange={e=>setSort(e.target.value)}><option value="recommended">Recommended</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
      </div>
      <div className="mb-5 flex items-center justify-between"><p aria-live="polite" className="text-sm text-slate-600">{filtered.length} sample {filtered.length===1?"home":"homes"}</p><button className="text-sm font-bold text-navy underline underline-offset-4" onClick={reset}>Reset filters</button></div>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map(h=><article key={h.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:shadow-lg">
          <div className="relative h-56 bg-slate-200">
            {/* Native responsive images keep the standalone static export independent of Next.js image optimization. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="h-full w-full object-cover" alt="Illustrative apartment interior" width={800} height={450} loading="lazy" decoding="async" src={"https://images.unsplash.com/photo-"+h.image+"?auto=format&fit=crop&w=800&q=80"} srcSet={[400,640,800].map(w=>"https://images.unsplash.com/photo-"+h.image+"?auto=format&fit=crop&w="+w+"&q=80 "+w+"w").join(", ")} sizes="(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" />
            <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-navy">Sample listing</span>
            <button type="button" aria-label={saved.includes(h.id)?"Remove "+h.title+" from saved homes":"Save "+h.title} aria-pressed={saved.includes(h.id)} className="absolute right-3 top-3 grid size-11 place-items-center rounded-full bg-white text-2xl text-navy shadow-sm" onClick={()=>setSaved(prev=>prev.includes(h.id)?prev.filter(id=>id!==h.id):[...prev,h.id])}>{saved.includes(h.id)?"♥":"♡"}</button>
          </div>
          <div className="p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#466b58]">{h.type} · {h.size} m²</p>
            <h3 className="mt-2 text-lg font-bold text-navy">{h.title}</h3>
            <p className="mt-1 text-sm text-slate-600">{h.location}, Île-de-France</p>
            <div className="mt-4 flex items-baseline gap-1"><span className="text-2xl font-extrabold text-navy">€{h.rent}</span><span className="text-sm text-slate-500">/ month</span></div>
            <details className="mt-4 border-t border-slate-100 pt-4"><summary className="cursor-pointer font-semibold text-navy">View details</summary><p className="mt-2 text-sm leading-6 text-slate-600">This is a fictional example. Real photographs, full rent and fee breakdown, agent identity and availability will be required for live listings.</p></details>
          </div>
        </article>)}
      </div>
      {filtered.length===0&&<div className="rounded-2xl bg-background p-10 text-center"><h3 className="font-bold text-navy">No matching homes</h3><p className="mt-2 text-slate-600">Try another area or raise your budget.</p><button className="primary-button mt-5" onClick={reset}>Reset filters</button></div>}
    </div>
  </section>;
}
