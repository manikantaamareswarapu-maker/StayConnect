"use client";
import { useEffect, useState } from "react";
import { getSupabase, supabaseConfigured } from "../lib/supabase-browser";

type Home = { id: string; title: string; city: string; postal_code: string; housing_type: string; monthly_rent: number; security_deposit: number | null; agency_fee: number | null; bills_included: boolean | null; surface_m2: number | null; description: string; agents: {business_name:string;business_phone:string} | null };

export default function LiveHomes(){
  const [homes,setHomes]=useState<Home[]>([]);
  const [loading,setLoading]=useState(supabaseConfigured);
  const [error,setError]=useState("");
  const [refresh,setRefresh]=useState(0);
  const [city,setCity]=useState("");
  const [max,setMax]=useState("");
  useEffect(()=>{
    const supabase=getSupabase();
    if(!supabase)return;
    let active=true;
    void supabase.from("properties").select("id,title,city,postal_code,housing_type,monthly_rent,security_deposit,agency_fee,bills_included,surface_m2,description,agents(business_name,business_phone)").eq("status","published").order("created_at",{ascending:false}).limit(100).then(({data,error})=>{
      if(!active)return;
      if(error){setError(error.message);setHomes([]);}else{setError("");setHomes((data??[]) as unknown as Home[]);}
      setLoading(false);
    });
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
      <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{filtered.map(h=><article key={h.id} className="rounded-2xl border border-slate-200 p-6"><p className="text-sm text-[#466b58]">{h.housing_type.replaceAll("-"," ")}{h.surface_m2?" · "+h.surface_m2+" m²":""}</p><h3 className="mt-2 text-xl font-bold text-navy">{h.title}</h3><p className="mt-2 text-slate-600">{h.city} {h.postal_code}</p><p className="mt-3 text-2xl font-extrabold text-navy">€{h.monthly_rent}<span className="text-sm font-normal"> / month</span></p><p className="mt-2 text-sm">Deposit: {h.security_deposit===null?"Confirm with agent":"€"+h.security_deposit} · Agency fee: {h.agency_fee===null?"Confirm with agent":"€"+h.agency_fee}</p><p className="mt-2 text-sm">Bills: {h.bills_included===null?"Not specified":h.bills_included?"Included":"Not included"}</p><p className="mt-3 text-sm leading-6">{h.description}</p>{h.agents&&<div className="mt-4 border-t border-slate-200 pt-4"><p className="text-sm font-semibold text-navy">{h.agents.business_name}</p><a className="primary-button mt-2" href={"tel:"+h.agents.business_phone.replace(/[^+\d]/g,"")}>Call agent</a></div>}</article>)}</div>
    </>}
  </div></section>;
}
