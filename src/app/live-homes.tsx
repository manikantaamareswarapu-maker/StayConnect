"use client";
import { useEffect, useState } from "react";
import { getSupabase, supabaseConfigured } from "../lib/supabase-browser";
import PropertyPhotos, { signedPhotoURLs, type PhotoRow } from "./property-photos";

type Home = { cover?:string; id: string; title: string; city: string; postal_code: string; housing_type: string; monthly_rent: number; security_deposit: number | null; agency_fee: number | null; bills_included: boolean | null; surface_m2: number | null; description: string; agents: {business_name:string;business_phone:string} | null };

export default function LiveHomes(){
  const [homes,setHomes]=useState<Home[]>([]);
  const [loading,setLoading]=useState(supabaseConfigured);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [city,setCity]=useState("");
  const [max,setMax]=useState("");
  const [viewPhotos,setViewPhotos]=useState<string|null>(null);
  useEffect(()=>{
    const supabase=getSupabase();
    if(!supabase)return;
    let active=true;
    async function load(){
      const {data,error}=await supabase!.from("properties").select("id,title,city,postal_code,housing_type,monthly_rent,security_deposit,agency_fee,bills_included,surface_m2,description,agents!inner(business_name,business_phone,verification_status)").eq("status","published").eq("agents.verification_status","verified").order("created_at",{ascending:false}).limit(100);
      if(!active)return;
      if(error){setError(error.message);setHomes([]);setLoading(false);return;}
      const rows=(data??[]) as unknown as Home[];
      try{
        if(rows.length){
          const result=await supabase!.from("property_photos").select("id,property_id,storage_path,display_order").in("property_id",rows.map(h=>h.id)).order("display_order").limit(1000);
          if(result.error)throw result.error;
          const first=new Map<string,PhotoRow>();
          for(const photo of (result.data??[]) as PhotoRow[]){if(!first.has(photo.property_id))first.set(photo.property_id,photo);}
          const urls=await signedPhotoURLs(Array.from(first.values(),p=>p.storage_path));
          for(const home of rows){const photo=first.get(home.id);if(photo)home.cover=urls.get(photo.storage_path);}
        }
      }catch{ /* Listings remain usable if an image could not be signed. */ }
      if(active){setError("");setHomes(rows);setLoading(false);}
    }
    void load().catch(()=>{if(active){setError("Could not load approved listings.");setLoading(false);}});
    return()=>{active=false;};
  },[refresh]);
  if(!supabaseConfigured)return <section id="homes" className="bg-white px-5 py-12"><div className="mx-auto max-w-7xl"><h2 className="text-3xl font-bold text-navy">Available homes</h2><p className="mt-2 text-slate-600">Connect the database to see approved live listings. Sample listings are below.</p></div></section>;
  const filtered=homes.filter(h=>(!city||h.city.toLowerCase().includes(city.toLowerCase()))&&(!max||h.monthly_rent<=Number(max)));
  return <section id="homes" className="bg-white px-5 py-14 sm:px-8"><div className="mx-auto max-w-7xl">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-3xl font-extrabold text-navy">Available homes</h2><button className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-navy" onClick={()=>{setLoading(true);setRefresh(r=>r+1);}}>Refresh</button></div>
    <p className="mt-2 text-slate-600">Only approved listings from verified agents appear here.</p>
    {loading?<p role="status" className="mt-8">Loading available homes…</p>:error?<p role="alert" className="mt-6 rounded-xl bg-red-50 p-5 text-red-900">Unable to load properties. {error}</p>:homes.length===0?<div className="mt-6 rounded-2xl bg-background p-8 text-center"><h3 className="font-bold text-navy">No approved listings yet</h3><p className="mt-2 text-slate-600">We are onboarding agents. Sample homes below demonstrate the search experience.</p></div>:<>
      <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="field-label">City<input placeholder="e.g. Cergy" value={city} onChange={e=>setCity(e.target.value)}/></label><label className="field-label">Max rent (€)<input type="number" min={0} value={max} onChange={e=>setMax(e.target.value)}/></label></div>
      <p className="mt-4 text-sm text-slate-600">{filtered.length} matching homes</p>
      <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{filtered.map(h=><article key={h.id} className="overflow-hidden rounded-2xl border border-slate-200"><div className="aspect-[16/10] bg-background">{h.cover?
      // Signed URLs must stay out of the image optimizer.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={h.cover} alt={"Accommodation: "+h.title} className="h-full w-full object-cover" loading="lazy" referrerPolicy="no-referrer"/>:<div className="grid h-full place-items-center text-sm text-slate-500">No photo available</div>}</div><div className="p-6"><p className="text-sm text-[#466b58]">{h.housing_type.replaceAll("-"," ")}{h.surface_m2?" · "+h.surface_m2+" m²":""}</p><h3 className="mt-2 text-xl font-bold text-navy">{h.title}</h3><p className="mt-2 text-slate-600">{h.city} {h.postal_code}</p><p className="mt-3 text-2xl font-extrabold text-navy">€{h.monthly_rent}<span className="text-sm font-normal"> / month</span></p><p className="mt-2 text-sm">Deposit: {h.security_deposit===null?"Confirm with agent":"€"+h.security_deposit} · Agency fee: {h.agency_fee===null?"Confirm with agent":"€"+h.agency_fee}</p><p className="mt-2 text-sm">Bills: {h.bills_included===null?"Not specified":h.bills_included?"Included":"Not included"}</p><p className="mt-3 text-sm leading-6">{h.description}</p><button type="button" className="mt-3 text-sm font-semibold text-navy underline" aria-expanded={viewPhotos===h.id} onClick={()=>setViewPhotos(viewPhotos===h.id?null:h.id)}>{viewPhotos===h.id?"Hide photos":"View property photos"}</button>{viewPhotos===h.id&&<div className="mt-3"><PropertyPhotos key={h.id} propertyId={h.id}/></div>}{h.agents&&<div className="mt-4 border-t border-slate-200 pt-4"><p className="text-sm font-semibold text-navy">{h.agents.business_name}</p><a className="primary-button mt-2" href={"tel:"+h.agents.business_phone.replace(/[^+\d]/g,"")}>Call agent</a></div>}</div></article>)}</div>
    </>}
  </div></section>;
}
