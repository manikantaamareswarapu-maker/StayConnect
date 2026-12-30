"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getSupabase, supabaseConfigured } from "../lib/supabase-browser";
import { contactNumber, filterHomes } from "../lib/student-homes";
import ListingActions from "./listing-actions";
import PropertyPhotos, { signedPhotoURLs, type PhotoRow } from "./property-photos";

type Home = {
  cover?: string; id: string; title: string; city: string; postal_code: string;
  housing_type: string; monthly_rent: number; security_deposit: number | null;
  agency_fee: number | null; bills_included: boolean | null; surface_m2: number | null;
  description: string; availability_date: string | null; availability_note: string | null;
  furnished: boolean | null; kitchen: boolean | null; proof_of_address: boolean | null;
  agents: { business_name: string; business_phone: string } | null;
};
type LoadResult = { key: string; homes: Home[]; saved: string[]; unavailable: string[]; error: string };
const button = "rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-100 disabled:opacity-50";
const money = (value: number | null) => value === null ? "Confirm with agent" : new Intl.NumberFormat("en-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(value);
const homeFields = "id,title,city,postal_code,housing_type,monthly_rent,security_deposit,agency_fee,bills_included,surface_m2,description,availability_date,availability_note,furnished,kitchen,proof_of_address,agents!inner(business_name,business_phone,verification_status)";

export default function LiveHomes({ savedOnly = false }: { savedOnly?: boolean }) {
  const [session, setSession] = useState<{ ready: boolean; userId: string | null }>({ ready: !supabaseConfigured, userId: null });
  const [result, setResult] = useState<LoadResult | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [city, setCity] = useState("");
  const [max, setMax] = useState("");
  const [type, setType] = useState("");
  const [sort, setSort] = useState("recent");
  const [noDeposit, setNoDeposit] = useState(false);
  const [bills, setBills] = useState(false);
  const [moveIn,setMoveIn]=useState("");
  const [noFee,setNoFee]=useState(false);
  const [viewPhotos, setViewPhotos] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ userId: string; error: boolean; message: string } | null>(null);

  useEffect(() => {
    const client = getSupabase();
    if (!client) return;
    let active = true;
    const { data: { subscription } } = client.auth.onAuthStateChange((_event, current) => {
      if (active) setSession({ ready: true, userId: current?.user.id ?? null });
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  const key = (session.userId ?? "guest") + ":" + refresh;
  const current = result?.key === key ? result : null;
  useEffect(() => {
    const client = getSupabase();
    if (!client || !session.ready || (savedOnly && !session.userId)) return;
    let active = true;
    async function load() {
      const saved: string[] = [];
      if (session.userId) {
        const response = await client!.from("saved_properties").select("property_id").eq("user_id", session.userId).order("created_at", { ascending: false }).limit(1000);
        if (response.error) throw response.error;
        saved.push(...(response.data ?? []).map(row => row.property_id as string));
      }
      const rows: Home[] = [];
      if (!savedOnly || saved.length > 0) {
        const query = () => client!.from("properties").select(homeFields)
          .eq("status", "published").eq("agents.verification_status", "verified").eq("occupancy_review_required", false);
        if (savedOnly) {
          for (let i = 0; i < saved.length; i += 100) {
            const response = await query().in("id", saved.slice(i, i + 100));
            if (response.error) throw response.error;
            rows.push(...(response.data ?? []) as unknown as Home[]);
          }
          rows.sort((a, b) => saved.indexOf(a.id) - saved.indexOf(b.id));
        } else {
          const response = await query().order("created_at", { ascending: false }).limit(100);
          if (response.error) throw response.error;
          rows.push(...(response.data ?? []) as unknown as Home[]);
        }
      }
      if (!active) return;
      try {
        for (let i = 0; i < rows.length; i += 100) {
          const batch = rows.slice(i, i + 100);
          const response = await client!.from("property_photos").select("id,property_id,storage_path,display_order").in("property_id", batch.map(h => h.id)).order("display_order").limit(1000);
          if (response.error) continue;
          const first = new Map<string, PhotoRow>();
          for (const photo of (response.data ?? []) as PhotoRow[]) if (!first.has(photo.property_id)) first.set(photo.property_id, photo);
          const urls = await signedPhotoURLs(Array.from(first.values(), photo => photo.storage_path));
          for (const home of batch) {
            const photo = first.get(home.id);
            if (photo) home.cover = urls.get(photo.storage_path);
          }
        }
      } catch { /* Photos are optional; keep listings usable. */ }
      if (active) setResult({ key, homes: rows, saved, unavailable: savedOnly ? saved.filter(id => !rows.some(h => h.id === id)) : [], error: "" });
    }
    void load().catch(() => { if (active) setResult({ key, homes: [], saved: [], unavailable: [], error: "Could not load homes or your shortlist. Please refresh." }); });
    return () => { active = false; };
  }, [session.ready, session.userId, savedOnly, key]);

  async function toggleSave(id: string) {
    const client = getSupabase();
    if (!client || !session.userId || !current || busy) return;
    const userId = session.userId;
    const remove = current.saved.includes(id);
    setBusy(true);
    setNotice(null);
    try {
      const response = remove
        ? await client.from("saved_properties").delete().eq("user_id", userId).eq("property_id", id)
        : await client.from("saved_properties").insert({ user_id: userId, property_id: id });
      if (response.error) throw response.error;
      setNotice({ userId, error: false, message: remove ? "Removed from your shortlist." : "Saved to your shortlist." });
      setRefresh(n => n + 1);
    } catch {
      setNotice({ userId, error: true, message: "Could not update your shortlist. Refresh and try again." });
    } finally { setBusy(false); }
  }
  function reset() { setCity(""); setMax(""); setType(""); setSort("recent"); setNoDeposit(false); setBills(false); setMoveIn(""); setNoFee(false); }
  const filtered = filterHomes(current?.homes ?? [], { city, type, max, sort, noDeposit, bills, moveIn, noFee });

  if (!supabaseConfigured) return <section id="homes" className="bg-white px-5 py-12"><div className="mx-auto max-w-7xl"><h2 className="text-3xl font-bold text-navy">{savedOnly ? "Saved homes" : "Available homes"}</h2><p className="mt-2 text-slate-600">Connect the database to use live listings and saved homes.</p></div></section>;
  return <section id="homes" className="bg-white px-5 py-14 sm:px-8"><div className="mx-auto max-w-7xl">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-3xl font-extrabold text-navy">{savedOnly ? "Your saved homes" : "Available homes"}</h2><p className="mt-2 text-slate-600">{savedOnly ? "Keep your shortlist together and compare available rentals." : "Only approved listings from verified agents appear here."}</p></div>
      <div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={() => setRefresh(r => r + 1)}>Refresh</button>{!savedOnly && <Link href="/student" className={button}>♡ My saved homes{session.userId && current && !current.error ? " (" + current.saved.length + ")" : ""}</Link>}</div>
    </div>
    {!session.ready ? <p role="status" className="mt-8">Checking your account…</p> : savedOnly && !session.userId ? <div className="mt-6 rounded-2xl bg-background p-8 text-center"><h3 className="text-xl font-bold text-navy">Sign in to see your shortlist</h3><p className="mt-2 text-slate-600">Your saved homes are private to your account.</p><Link className="primary-button mt-5" href="/#account">Sign in / Create account</Link></div> : !current ? <p role="status" className="mt-8">Loading homes…</p> : current.error ? <p role="alert" className="mt-6 rounded-xl bg-red-50 p-5 text-red-900">{current.error}</p> : <>
      {notice && notice.userId === session.userId && <p role={notice.error ? "alert" : "status"} className={"mt-5 rounded-xl p-3 text-sm " + (notice.error ? "bg-red-50 text-red-900" : "bg-green-50 text-green-900")}>{notice.message}</p>}
      {savedOnly && current.unavailable.length > 0 && <div className="mt-6 rounded-2xl border border-slate-200 p-4"><h3 className="font-bold text-navy">No longer available ({current.unavailable.length})</h3><p className="mt-1 text-sm text-slate-600">These saved listings are no longer publicly available.</p>{current.unavailable.map((id, i) => <div key={id} className="mt-2 flex items-center justify-between gap-3"><span className="text-sm">Unavailable listing {i + 1}</span><button className={button} disabled={busy} onClick={() => void toggleSave(id)}>Remove</button></div>)}</div>}
      {current.homes.length === 0 ? <div className="mt-6 rounded-2xl bg-background p-8 text-center"><h3 className="text-lg font-bold text-navy">{savedOnly ? "No available saved homes yet" : "No approved listings yet"}</h3><p className="mt-2 text-slate-600">{savedOnly ? "Save a home while browsing available properties." : "We are onboarding agents. Sample homes below demonstrate the search experience."}</p>{savedOnly && <Link href="/#homes" className="primary-button mt-5">Explore homes</Link>}</div> : <>
        <div className="mt-6 rounded-2xl border border-slate-200 bg-background p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="field-label">City or postal code<input placeholder="e.g. Nanterre or 92000" value={city} onChange={e => setCity(e.target.value)}/></label>
            <label className="field-label">Housing type<select value={type} onChange={e => setType(e.target.value)}><option value="">All types</option><option value="shared-room">Shared room</option><option value="studio">Studio</option><option value="student-residence">Student residence</option><option value="apartment">Apartment</option></select></label>
            <label className="field-label">Max monthly rent (€)<input type="number" min={0} value={max} placeholder="Any budget" onChange={e => setMax(e.target.value)}/></label>
            <label className="field-label">Sort by<select value={sort} onChange={e => setSort(e.target.value)}><option value="recent">Most recent</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></label>
          </div>
          <div className="mt-4 flex flex-wrap items-end gap-5 text-sm text-navy"><label className="field-label">Available by (known date)<input type="date" value={moveIn} onChange={e=>setMoveIn(e.target.value)}/></label><label className="flex gap-2 items-center"><input type="checkbox" checked={noFee} onChange={e=>setNoFee(e.target.checked)}/>No agency fee</label><label className="flex gap-2 items-center"><input type="checkbox" checked={noDeposit} onChange={e => setNoDeposit(e.target.checked)}/>No deposit</label><label className="flex gap-2 items-center"><input type="checkbox" checked={bills} onChange={e => setBills(e.target.checked)}/>Bills included</label><button className="font-bold underline" onClick={reset}>Reset filters</button></div>
        </div>
        <p aria-live="polite" className="mt-5 text-sm text-slate-600">{filtered.length} matching homes{!savedOnly && current.homes.length === 100 ? " (latest 100 listings)" : ""}</p>
        {filtered.length === 0 && <div className="mt-4 rounded-2xl bg-background p-8 text-center text-slate-600">No matching homes. <button onClick={reset} className="font-bold text-navy underline">Reset filters</button></div>}
        <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{filtered.map(h => {
          const saved = current.saved.includes(h.id);
          const phone = h.agents ? contactNumber(h.agents.business_phone) : null;
          return <article key={h.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="relative aspect-[16/10] bg-background">
              {h.cover ?
                // Signed URLs must stay out of the image optimizer.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={h.cover} alt={"Accommodation: " + h.title} className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer"/> :
                <div className="grid h-full place-items-center text-sm text-slate-500">No photo available</div>}
              {session.userId ? <button className="absolute right-3 top-3 rounded-full bg-white px-3 py-2 text-lg font-bold text-navy shadow-sm disabled:opacity-50" aria-pressed={saved} aria-label={(saved ? "Remove " : "Save ") + h.title} disabled={busy} onClick={() => void toggleSave(h.id)}>{saved ? "♥" : "♡"}</button> : <Link className="absolute right-3 top-3 rounded-full bg-white px-3 py-2 text-sm font-bold text-navy shadow-sm" href="/#account">♡ Sign in to save</Link>}
            </div>
            <div className="p-5">
              <p className="text-xs font-bold uppercase text-[#466b58]">{h.housing_type.replaceAll("-", " ")}{h.surface_m2 ? " · " + h.surface_m2 + " m²" : ""}</p>
              <h3 className="mt-2 text-xl font-bold text-navy">{h.title}</h3><p className="mt-1 text-sm text-slate-600">{h.city} {h.postal_code}</p>
              <p className="mt-3 text-2xl font-extrabold text-navy">{money(h.monthly_rent)}<span className="text-sm font-normal"> / month</span></p>
              <div className="mt-3 space-y-1 text-sm text-slate-700"><p>Deposit: {money(h.security_deposit)}</p><p>Agency fee: {money(h.agency_fee)}</p><p>Bills: {h.bills_included === null ? "Not specified" : h.bills_included ? "Included" : "Not included"}</p><p>Availability: {h.availability_date ?? h.availability_note ?? "Confirm with agent"}</p></div>
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-[#466b58]">{h.furnished && <span className="rounded-full bg-green-50 px-3 py-1">Furnished</span>}{h.kitchen && <span className="rounded-full bg-green-50 px-3 py-1">Kitchen</span>}{h.proof_of_address && <span className="rounded-full bg-green-50 px-3 py-1">Proof of address indicated</span>}</div>
              <p className="mt-3 break-words whitespace-pre-wrap text-sm leading-6">{h.description}</p>
              <button type="button" className="mt-3 text-sm font-semibold text-navy underline" aria-expanded={viewPhotos === h.id} onClick={() => setViewPhotos(viewPhotos === h.id ? null : h.id)}>{viewPhotos === h.id ? "Hide photos" : "View property photos"}</button>
              {viewPhotos === h.id && <div className="mt-3"><PropertyPhotos key={h.id} propertyId={h.id}/></div>}
              {h.agents && <div className="mt-4 border-t border-slate-200 pt-4"><p className="text-sm font-semibold text-navy">{h.agents.business_name}</p>{phone ? <div className="mt-3 flex flex-wrap gap-2"><a className="primary-button text-sm" href={"tel:" + phone}>Call agent</a><a className={button} href={"https://wa.me/" + phone.slice(1) + "?text=" + encodeURIComponent("Hello, I found your listing on Stay Connect: " + h.title + ". Is it still available?")} target="_blank" rel="noopener noreferrer">WhatsApp</a></div> : <p className="mt-2 text-sm text-slate-600">Contact number needs confirmation.</p>}</div>}
              {session.userId ? <ListingActions key={session.userId+":"+h.id} propertyId={h.id} userId={session.userId} phone={phone} title={h.title}/> : <Link className="mt-3 block text-xs font-semibold text-navy underline" href="/#account">Sign in to record an enquiry or report this listing</Link>}
            </div>
          </article>;
        })}</div>
      </>}
      <p className="mt-6 text-sm text-slate-600">Confirm availability, total costs and documents with the agent. Stay Connect does not collect rental payments. Do not send money before verifying the accommodation and rental process.</p>
    </>}
  </div></section>;
}
