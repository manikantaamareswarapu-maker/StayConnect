"use client";

import Link from "next/link";
import EnquiryPanel from "../enquiry-panel";
import EmailPilot from "./email-pilot";
import PropertyPhotos, { signedPhotoURLs } from "../property-photos";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "../../lib/supabase-browser";

type Agent = {user_id:string;business_name:string;business_phone:string;verification_status:string;created_at:string};
type Details = {agent_id:string;siret:string|null;authorization_reference:string|null};
type Property = {id:string;agent_id:string;title:string;description:string;housing_type:string;city:string;postal_code:string;monthly_rent:number;security_deposit:number|null;agency_fee:number|null;occupancy_review_required:boolean;status:string;availability_note:string|null;availability_date:string|null};
type Profile = {id:string;display_name:string;created_at:string};
type Address = {property_id:string;exact_address:string|null};
type Data = {agents:Agent[];details:Details[];properties:Property[];profiles:Profile[];addresses:Address[]};
type Access = {userId:string;allowed:boolean;data?:Data;error?:string};
type Tab = "agents"|"properties"|"profiles";

const button = "rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed";
const primary = "rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed";
const money = (value:number|null) => value===null?"Not provided":new Intl.NumberFormat("en-IE",{style:"currency",currency:"EUR"}).format(value);
const label = (value:string)=>value.replaceAll("_"," ").replaceAll("-"," ");
function Status({value}:{value:string}) {
  const color=value==="verified"||value==="published"?"bg-emerald-100 text-emerald-900":value==="pending"?"bg-amber-100 text-amber-900":"bg-slate-100 text-slate-700";
  return <span className={"inline-block rounded-full px-3 py-1 text-xs font-bold capitalize "+color}>{label(value)}</span>;
}

export default function AdminPage(){
  const [user,setUser]=useState<User|null>(null);
  const [ready,setReady]=useState(!supabaseConfigured);
  const [access,setAccess]=useState<Access|null>(null);
  const [revision,setRevision]=useState(0);
  const [tab,setTab]=useState<Tab>("agents");
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  const [expanded,setExpanded]=useState<string|null>(null);

  useEffect(()=>{
    const client=getSupabase();
    if(!client)return;
    let active=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{
      if(active){setUser(session?.user??null);setReady(true);}
    });
    void client.auth.getUser().then(({data})=>{
      if(active){setUser(data.user);setReady(true);}
    });
    return ()=>{active=false;subscription.unsubscribe();};
  },[]);

  const userId=user?.id;
  useEffect(()=>{
    if(!userId)return;
    const client=getSupabase();
    if(!client)return;
    let active=true;
    async function load(){
      const member=await client!.from("admin_memberships").select("user_id").eq("user_id",userId!).maybeSingle();
      if(!active)return;
      if(member.error){setAccess({userId:userId!,allowed:false,error:"Unable to check administrator access."});return;}
      if(!member.data){setAccess({userId:userId!,allowed:false});return;}
      const [agents,details,properties,profiles,addresses]=await Promise.all([
        client!.from("agents").select("user_id,business_name,business_phone,verification_status,created_at").order("created_at",{ascending:false}).limit(200),
        client!.from("agent_verification_details").select("agent_id,siret,authorization_reference").limit(200),
        client!.from("properties").select("id,agent_id,title,description,housing_type,city,postal_code,monthly_rent,security_deposit,agency_fee,occupancy_review_required,status,availability_note,availability_date").order("created_at",{ascending:false}).limit(200),
        client!.from("profiles").select("id,display_name,created_at").order("created_at",{ascending:false}).limit(200),
        client!.from("property_private_details").select("property_id,exact_address").limit(200)
      ]);
      if(!active)return;
      const failure=agents.error||details.error||properties.error||profiles.error||addresses.error;
      if(failure){setAccess({userId:userId!,allowed:true,error:failure.message});return;}
      setAccess({userId:userId!,allowed:true,data:{agents:agents.data??[],details:details.data??[],properties:properties.data??[],profiles:profiles.data??[],addresses:addresses.data??[]}});
    }
    void load().catch(()=>{if(active)setAccess({userId:userId!,allowed:false,error:"Could not load the dashboard. Try refreshing."});});
    return ()=>{active=false;};
  },[userId,revision]);

  const current=access?.userId===userId?access:null;
  const data=current?.data;

  async function moderateAgent(agent:Agent,next:"verified"|"rejected"|"suspended"){
    if(!current?.allowed||!data||busy)return;
    const detail=data.details.find(d=>d.agent_id===agent.user_id);
    if(next==="verified"&&(!detail?.authorization_reference?.trim()||!window.confirm("Confirm that you independently checked this professional's authorization and business identity. A SIRET number alone is not proof of authorization.")))return;
    if(next!=="verified"&&!window.confirm(next==="suspended"?"Suspend this agent? Their listings will no longer be publicly visible.":"Reject this application?"))return;
    const client=getSupabase();if(!client)return;
    setBusy(true);setError("");setNotice("");
    try{
      const result=await client.from("agents").update({verification_status:next}).eq("user_id",agent.user_id).eq("verification_status",agent.verification_status).select("user_id").single();
      if(result.error)throw result.error;
      setNotice("Agent status updated to "+next+".");setRevision(v=>v+1);
    }catch(e){setError((e as {message?:string})?.message??"Unable to update agent.");}
    finally{setBusy(false);}
  }

  async function moderateProperty(property:Property,next:"published"|"needs_changes"|"withdrawn"|"rented"){
    if(!current?.allowed||!data||busy)return;
    if(next==="published"){
      const agent=data.agents.find(a=>a.user_id===property.agent_id);
      if(property.status!=="pending"||agent?.verification_status!=="verified"||property.agency_fee===null||property.security_deposit===null||property.occupancy_review_required){setError("This listing is not ready to publish.");return;}
      if(!window.confirm("Confirm that you checked the listing, availability, charges, agent authorization and legal requirements. Publish to the public listings?"))return;
    }else if(!window.confirm("Change this listing to "+label(next)+"?"))return;
    const client=getSupabase();if(!client)return;
    setBusy(true);setNotice("");setError("");
    try{
      if(next==="published"){
        const photos=await client.from("property_photos").select("storage_path").eq("property_id",property.id).order("display_order").limit(8);
        if(photos.error)throw photos.error;
        const urls=await signedPhotoURLs((photos.data??[]).map(p=>p.storage_path));
        if(!urls.size)throw new Error("At least one actual accommodation photo must be available before publishing.");
      }
      const result=await client.from("properties").update({status:next}).eq("id",property.id).eq("status",property.status).select("id").single();
      if(result.error)throw result.error;
      setNotice("Listing status updated to "+label(next)+".");setRevision(v=>v+1);
    }catch(e){setError((e as {message?:string})?.message??"Unable to update listing.");}
    finally{setBusy(false);}
  }

  function changeTab(next:Tab){setTab(next);setSearch("");setFilter("all");setExpanded(null);}
  const term=search.trim().toLowerCase();
  const matches=(value:string)=>value.toLowerCase().includes(term);
  const agents=data?.agents.filter(a=>(filter==="all"||a.verification_status===filter)&&(matches(a.business_name)||matches(a.business_phone)))??[];
  const properties=data?.properties.filter(p=>(filter==="all"||p.status===filter)&&(matches(p.title)||matches(p.city)||matches(p.postal_code)))??[];
  const profiles=data?.profiles.filter(p=>matches(p.display_name))??[];
  const states=tab==="agents"?["pending","verified","rejected","suspended"]:["draft","pending","published","needs_changes","rented","withdrawn"];
  return <main className="min-h-screen bg-background">
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="Stay Connect home"><span className="brand-mark" aria-hidden="true"><span/></span><span className="text-xl font-extrabold text-navy">Stay<span>Connect</span></span></Link>
        <Link href="/#account" className={button}>Back to my account</Link>
      </div>
    </header>
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">Admin dashboard</h1>
      {!supabaseConfigured?<p className="mt-5 rounded-xl bg-white p-5">Database connection is not configured.</p>:!ready?<p className="mt-5" role="status">Checking your session…</p>:!user?<div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><p>Sign in using an authorized administrator account.</p><Link className={primary+" mt-4 inline-block"} href="/#account">Sign in</Link></div>:!current?<p className="mt-5" role="status">Checking administrator access…</p>:!current.allowed?<div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><p role="alert">{current.error??"Access denied. This area is restricted to administrators."}</p><Link className={button+" mt-4 inline-block"} href="/">Return to Stay Connect</Link></div>:current.error?<div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6"><p role="alert">Dashboard could not load: {current.error}</p><button className={button+" mt-4"} onClick={()=>setRevision(v=>v+1)}>Retry</button></div>:data&&<>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-600">Signed in as an authorized administrator. Review each application before approval.</p><button disabled={busy} className={button} onClick={()=>{setRevision(v=>v+1);setNotice("");setError("");}}>Refresh dashboard</button></div>
        <EmailPilot key={user.id}/>
        <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
          {[["Saved profiles",data.profiles.length],["Pending agents",data.agents.filter(a=>a.verification_status==="pending").length],["Listings awaiting review",data.properties.filter(p=>p.status==="pending").length],["Published listings",data.properties.filter(p=>p.status==="published"&&data.agents.some(a=>a.user_id===p.agent_id&&a.verification_status==="verified")).length]].map(([title,count])=><div key={title} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold text-slate-600">{title}</p><p className="mt-2 text-3xl font-extrabold text-navy">{count}</p></div>)}
        </div>
        <p className="mt-2 text-xs text-slate-500">Pilot overview based on up to 200 records per section; profiles count only users who saved a display name.</p>
        <a href="#enquiries" className="mt-5 inline-block text-sm font-bold text-navy underline">View enquiries &amp; safety reports</a>
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-4">{(["agents","properties","profiles"] as Tab[]).map(t=><button key={t} type="button" aria-pressed={tab===t} className={tab===t?primary:button} onClick={()=>changeTab(t)}>{t==="agents"?"Agent applications":t==="properties"?"Property moderation":"Saved profiles"}</button>)}</div>
          <div className="mt-5 flex flex-wrap items-end gap-3"><label className="field-label flex-1 min-w-[180px]">Search<input placeholder={tab==="properties"?"Listing or city":tab==="agents"?"Business name or phone":"Display name"} value={search} onChange={e=>setSearch(e.target.value)}/></label>{tab!=="profiles"&&<label className="field-label">Status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{states.map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label>}</div>
          {notice&&<p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}
          {error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
          {tab==="agents"&&<div className="mt-5 space-y-3">
            {agents.length===0&&<p className="rounded-xl bg-background p-5 text-sm text-slate-600">No matching agent applications.</p>}
            {agents.map(a=>{const d=data.details.find(x=>x.agent_id===a.user_id);return <article key={a.user_id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold text-navy">{a.business_name}</h2><Status value={a.verification_status}/></div>
              <p className="mt-2 text-sm text-slate-600 break-all">{a.business_phone}</p>
              <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">SIRET (optional)</dt><dd className="font-medium">{d?.siret??"Not provided"}</dd></div><div><dt className="text-slate-500">Professional authorization reference</dt><dd className="break-all font-medium">{d?.authorization_reference??"Not provided"}</dd></div></dl>
              <div className="mt-4 flex flex-wrap gap-2">{a.verification_status!=="verified"&&<button disabled={busy||!d?.authorization_reference?.trim()} className={primary} onClick={()=>moderateAgent(a,"verified")}>Verify agent</button>}{a.verification_status==="pending"&&<button disabled={busy} className={button} onClick={()=>moderateAgent(a,"rejected")}>Reject</button>}{a.verification_status==="verified"&&<button disabled={busy} className={button} onClick={()=>moderateAgent(a,"suspended")}>Suspend agent</button>}</div>
            </article>;})}
          </div>}
          {tab==="properties"&&<div className="mt-5 space-y-3">
            {properties.length===0&&<p className="rounded-xl bg-background p-5 text-sm text-slate-600">No matching property listings.</p>}
            {properties.map(p=>{const agent=data.agents.find(a=>a.user_id===p.agent_id);const canPublish=p.status==="pending"&&agent?.verification_status==="verified"&&p.agency_fee!==null&&p.security_deposit!==null&&!p.occupancy_review_required;return <article key={p.id} className="rounded-xl border border-slate-200 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-bold text-navy">{p.title}</h2><Status value={p.status}/></div>
              <p className="mt-2 text-sm text-slate-600">{p.city} {p.postal_code} · {label(p.housing_type)} · {money(p.monthly_rent)}/month</p><p className="mt-1 text-xs text-slate-500">Agent: {agent?.business_name??"Not loaded"} · {agent?.verification_status??"Unknown"}</p>
              <div className="mt-3 flex flex-wrap gap-2"><button className={button} onClick={()=>setExpanded(expanded===p.id?null:p.id)} aria-expanded={expanded===p.id}>{expanded===p.id?"Hide details":"Review details"}</button></div>
              {expanded===p.id&&<div className="mt-4 rounded-xl bg-background p-4 text-sm">
                <p className="whitespace-pre-wrap break-words">{p.description||"No description provided."}</p>
                <dl className="mt-4 grid gap-2 sm:grid-cols-2"><div><dt className="text-slate-500">Private address</dt><dd>{data.addresses.find(a=>a.property_id===p.id)?.exact_address??"Not provided"}</dd></div><div><dt className="text-slate-500">Availability</dt><dd>{p.availability_date??p.availability_note??"Not provided"}</dd></div><div><dt className="text-slate-500">Agency fee</dt><dd>{money(p.agency_fee)}</dd></div><div><dt className="text-slate-500">Security deposit</dt><dd>{money(p.security_deposit)}</dd></div></dl>
                <div className="mt-4"><PropertyPhotos key={p.id} propertyId={p.id}/></div>
                {p.occupancy_review_required&&<p className="mt-3 font-semibold text-amber-800">Occupancy restriction requires review; publication is blocked.</p>}
                {p.status==="pending"&&!canPublish&&<p className="mt-3 text-amber-800">Publication requires a verified agent, explicit fees and deposit, and no unresolved occupancy flag.</p>}
                <div className="mt-4 flex flex-wrap gap-2">{p.status==="pending"&&<><button className={primary} disabled={busy||!canPublish} onClick={()=>moderateProperty(p,"published")}>Approve &amp; publish</button><button className={button} disabled={busy} onClick={()=>moderateProperty(p,"needs_changes")}>Request changes</button></>}{p.status==="published"&&<button className={button} disabled={busy} onClick={()=>moderateProperty(p,"rented")}>Mark rented</button>}{!["withdrawn","rented"].includes(p.status)&&<button className={button} disabled={busy} onClick={()=>moderateProperty(p,"withdrawn")}>Withdraw listing</button>}</div>
              </div>}
            </article>;})}
          </div>}
          {tab==="profiles"&&<div className="mt-5 space-y-3"><p className="text-sm text-slate-600">Saved user profiles only. Passwords and private authentication records are not accessible here.</p>{profiles.length===0&&<p className="rounded-xl bg-background p-5 text-sm text-slate-600">No matching saved profiles.</p>}{profiles.map(p=><article key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-4"><div><p className="font-bold text-navy">{p.display_name}</p><p className="mt-1 text-xs text-slate-500">Profile saved {new Date(p.created_at).toLocaleDateString("en-GB")}</p></div><span className="text-xs font-semibold text-slate-600">{p.id===userId?"Administrator":data.agents.some(a=>a.user_id===p.id)?"Agent applicant":"Member"}</span></article>)}</div>}
        </div>
      </>}
    </div>
    {current?.allowed && data&&<EnquiryPanel mode="admin"/>}
  </main>;
}
