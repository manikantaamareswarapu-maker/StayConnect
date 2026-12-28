"use client";

import Link from "next/link";
import EnquiryPanel from "../enquiry-panel";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "../../lib/supabase-browser";
import PropertyPhotos from "../property-photos";
type Property={id:string;title:string;description:string;housing_type:string;city:string;postal_code:string;monthly_rent:number;security_deposit:number|null;agency_fee:number|null;surface_m2:number|null;availability_date:string|null;availability_note:string|null;bills_included:boolean|null;furnished:boolean|null;kitchen:boolean|null;proof_of_address:boolean|null;occupancy_review_required:boolean;status:string};
type PrivateAddress={property_id:string;exact_address:string|null};
type Account={userId:string;status:string;business:string;properties:Property[];addresses:PrivateAddress[];error?:string};
type Draft={title:string;description:string;housing_type:string;city:string;postal_code:string;monthly_rent:string;security_deposit:string;agency_fee:string;surface_m2:string;availability_date:string;availability_note:string;exact_address:string;bills_included:string;furnished:string;kitchen:string;proof_of_address:string;occupancy_review_required:boolean};
const draftEmpty:Draft={title:"",description:"",housing_type:"shared-room",city:"",postal_code:"",monthly_rent:"",security_deposit:"",agency_fee:"",surface_m2:"",availability_date:"",availability_note:"",exact_address:"",bills_included:"",furnished:"",kitchen:"",proof_of_address:"",occupancy_review_required:false};
const button="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-100 disabled:opacity-40";
const primary="rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40";
const label=(s:string)=>s.replaceAll("_"," ").replaceAll("-"," ");
const editable=(p:Property)=>["draft","needs_changes"].includes(p.status);
const number=(s:string)=>s===""?null:Number(s);
const choice=(s:string)=>s===""?null:s==="true";
const value=(v:unknown)=>v===null||v===undefined?"":String(v);
const propertyFields="id,title,description,housing_type,city,postal_code,monthly_rent,security_deposit,agency_fee,surface_m2,availability_date,availability_note,bills_included,furnished,kitchen,proof_of_address,occupancy_review_required,status";

export default function AgentPage(){
  const [user,setUser]=useState<User|null>(null);
  const previousUser=useRef<string|null>(null);
  const [ready,setReady]=useState(!supabaseConfigured);
  const [account,setAccount]=useState<Account|null>(null);
  const [version,setVersion]=useState(0);
  const [search,setSearch]=useState("");
  const [filter,setFilter]=useState("all");
  const [selected,setSelected]=useState<string|null>(null);
  const [editor,setEditor]=useState<{id:string|null;status:string;form:Draft}|null>(null);
  const [busy,setBusy]=useState(false);
  const [photosBusy,setPhotosBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    const client=getSupabase();if(!client)return;let active=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,session)=>{if(!active)return;const next=session?.user??null;if(previousUser.current!==(next?.id??null)){setAccount(null);setSelected(null);setEditor(null);setNotice("");setError("");}previousUser.current=next?.id??null;setUser(next);setReady(true);});
    return()=>{active=false;subscription.unsubscribe();};
  },[]);
  const userId=user?.id;
  useEffect(()=>{
    const client=getSupabase();if(!client||!userId)return;let active=true;
    async function load(){
      const agent=await client!.from("agents").select("business_name,verification_status").eq("user_id",userId!).maybeSingle();
      if(agent.error)throw agent.error;
      const status=agent.data?.verification_status??"not_applied";
      if(status!=="verified"){if(active)setAccount({userId:userId!,status,business:agent.data?.business_name??"",properties:[],addresses:[]});return;}
      const props=await client!.from("properties").select(propertyFields).eq("agent_id",userId!).order("created_at",{ascending:false}).limit(200);
      if(props.error)throw props.error;
      const properties=(props.data??[]) as Property[];
      const addresses=properties.length?await client!.from("property_private_details").select("property_id,exact_address").in("property_id",properties.map(p=>p.id)):{data:[],error:null};
      if(addresses.error)throw addresses.error;
      if(active)setAccount({userId:userId!,status,business:agent.data?.business_name??"",properties,addresses:addresses.data??[]});
    }
    void load().catch(e=>{if(active)setAccount({userId:userId!,status:"error",business:"",properties:[],addresses:[],error:(e as {message?:string})?.message??"Could not load account."});});
    return()=>{active=false;};
  },[userId,version]);
  const current=account?.userId===userId?account:null;
  const properties=current?.properties??[];
  const active=properties.find(p=>p.id===selected);
  const filtered=properties.filter(p=>(filter==="all"||p.status===filter)&&[p.title,p.city,p.postal_code].join(" ").toLowerCase().includes(search.trim().toLowerCase()));

  function openEditor(p?:Property){
    setError("");setNotice("");
    if(!p){setEditor({id:null,status:"draft",form:{...draftEmpty}});setSelected(null);return;}
    const form:Draft={...draftEmpty,title:p.title,description:p.description,housing_type:p.housing_type,city:p.city,postal_code:p.postal_code,monthly_rent:value(p.monthly_rent),security_deposit:value(p.security_deposit),agency_fee:value(p.agency_fee),surface_m2:value(p.surface_m2),availability_date:value(p.availability_date),availability_note:value(p.availability_note),exact_address:current?.addresses.find(a=>a.property_id===p.id)?.exact_address??"",bills_included:value(p.bills_included),furnished:value(p.furnished),kitchen:value(p.kitchen),proof_of_address:value(p.proof_of_address),occupancy_review_required:p.occupancy_review_required};
    setSelected(p.id);setEditor({id:p.id,status:p.status,form});
  }
  function change<K extends keyof Draft>(key:K,v:Draft[K]){setEditor(old=>old?{...old,form:{...old.form,[key]:v}}:null);}
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();const client=getSupabase();if(!editor||!client||!userId||current?.status!=="verified"||busy)return;
    const f=editor.form;setBusy(true);setError("");setNotice("");let id=editor.id;
    try{
      if(!f.title.trim()||!f.city.trim()||!/^\d{5}$/.test(f.postal_code)||Number(f.monthly_rent)<=0)throw new Error("Complete the required listing details.");
      const row={title:f.title.trim(),description:f.description.trim(),housing_type:f.housing_type,city:f.city.trim(),postal_code:f.postal_code,monthly_rent:Number(f.monthly_rent),security_deposit:number(f.security_deposit),agency_fee:number(f.agency_fee),surface_m2:number(f.surface_m2),availability_date:f.availability_date||null,availability_note:f.availability_note.trim()||null,bills_included:choice(f.bills_included),furnished:choice(f.furnished),kitchen:choice(f.kitchen),proof_of_address:choice(f.proof_of_address),occupancy_review_required:f.occupancy_review_required,status:"draft"};
      const result=id?await client.from("properties").update(row).eq("id",id).eq("agent_id",userId).eq("status",editor.status).select("id").single():await client.from("properties").insert({...row,agent_id:userId}).select("id").single();
      if(result.error)throw result.error;
      id=result.data.id;setSelected(id);setEditor(null);
      const old=await client.from("property_private_details").select("property_id").eq("property_id",id).maybeSingle();
      if(old.error)throw old.error;
      if(old.data||f.exact_address.trim()){
        const addr=old.data?await client.from("property_private_details").update({exact_address:f.exact_address.trim()||null}).eq("property_id",id).select("property_id").single():await client.from("property_private_details").insert({property_id:id,exact_address:f.exact_address.trim()});
        if(addr.error)throw new Error("Draft saved, but address was not saved. Reopen the draft and retry. "+addr.error.message);
      }
      setNotice("Draft saved. Add actual property photos and submit it for review.");
    }catch(e){setError((e as {message?:string})?.message??"Unable to save draft.");}
    finally{setBusy(false);setVersion(v=>v+1);}
  }
  async function status(p:Property,next:"pending"|"withdrawn"|"rented"){
    const client=getSupabase();if(!client||!userId||busy||photosBusy||current?.status!=="verified")return;
    if(next==="pending"){
      if(!editable(p)||p.agency_fee===null||p.security_deposit===null||p.occupancy_review_required){setError("Before submitting, enter the actual deposit and agency fee (0 if none), and resolve the occupancy restriction.");return;}
      const {count,error}=await client.from("property_photos").select("id",{count:"exact",head:true}).eq("property_id",p.id);
      if(error||!count){setError("Upload at least one actual property photo before submitting.");return;}
    }
    if(!window.confirm(next==="pending"?"Submit for administrator review? The listing stays private until approved.":"Change this listing to "+next+"?"))return;
    setBusy(true);setNotice("");setError("");
    try{
      const result=await client.from("properties").update({status:next}).eq("id",p.id).eq("agent_id",userId).eq("status",p.status).select("id").single();
      if(result.error)throw result.error;setNotice(next==="pending"?"Submitted for admin review.": "Listing marked "+next+".");setEditor(null);
    }catch(e){setError((e as {message?:string})?.message??"Could not update listing.");}
    finally{setBusy(false);setVersion(v=>v+1);}
  }
  return <main className="min-h-screen bg-background">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8"><Link href="/" className="flex items-center gap-3"><span className="brand-mark" aria-hidden="true"><span/></span><span className="text-xl font-extrabold text-navy">Stay<span>Connect</span></span></Link><Link href="/#account" className={button}>My account</Link></div></header>
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
      <h1 className="text-3xl font-extrabold text-navy sm:text-4xl">Agent dashboard</h1>
      {!supabaseConfigured?<p className="mt-4">Database connection is not configured.</p>:!ready?<p role="status" className="mt-4">Checking session…</p>:!user?<div className="mt-6 rounded-2xl bg-white p-6"><p>Sign in to your Stay Connect account.</p><Link className={primary+" mt-4 inline-block"} href="/#account">Sign in</Link></div>:!current?<p className="mt-4" role="status">Checking professional authorization…</p>:current.status!=="verified"?<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6"><p className="font-bold text-navy">Agent access: {label(current.status)}</p><p className="mt-2 text-sm text-slate-600">{current.error??"Complete your agent application and wait for an administrator to review your professional authorization before listing properties."}</p><Link className={primary+" mt-4 inline-block"} href="/#account">Agent application</Link><button className={button+" ml-2"} onClick={()=>setVersion(v=>v+1)}>Refresh status</button></div>:<>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-slate-600">{current.business} · Verified agent</p><div className="flex flex-wrap gap-2"><Link className={button} href="/#agents">Import WhatsApp listing</Link><button disabled={busy||photosBusy} className={primary} onClick={()=>openEditor()}>+ New property</button></div></div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">{[["Drafts",properties.filter(editable).length],["Under review",properties.filter(p=>p.status==="pending").length],["Published",properties.filter(p=>p.status==="published").length],["Rented",properties.filter(p=>p.status==="rented").length]].map(([l,n])=><div key={l} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs font-semibold text-slate-600">{l}</p><p className="mt-2 text-3xl font-extrabold text-navy">{n}</p></div>)}</div>
        {notice&&<p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">{notice}</p>}{error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
        <a href="#enquiries" className="mt-5 inline-block text-sm font-bold text-navy underline">View student enquiries</a>
        <div className="mt-7 grid gap-5 lg:grid-cols-[.8fr_1.2fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-extrabold text-navy">My properties</h2><button disabled={busy||photosBusy} className={button} onClick={()=>setVersion(v=>v+1)}>Refresh</button></div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="field-label">Search<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Title or city"/></label><label className="field-label">Status<select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All statuses</option>{["draft","needs_changes","pending","published","rented","withdrawn"].map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label></div>
            <div className="mt-4 space-y-3">{filtered.length===0&&<p className="rounded-xl bg-background p-4 text-sm text-slate-600">No matching listings. Create or import your first property.</p>}{filtered.map(p=><button type="button" key={p.id} disabled={busy||photosBusy} onClick={()=>{setSelected(p.id);setEditor(null);setError("");setNotice("");}} className={"block w-full rounded-xl border p-4 text-left "+(selected===p.id?"border-navy bg-background":"border-slate-200 hover:bg-background")}><div className="flex flex-wrap justify-between gap-2"><span className="font-bold text-navy">{p.title}</span><span className="rounded-full bg-sage/20 px-2 py-1 text-xs font-semibold capitalize text-navy">{label(p.status)}</span></div><p className="mt-1 text-sm text-slate-600">{p.city} · €{p.monthly_rent}/month</p></button>)}</div>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            {editor?<form onSubmit={save} className="space-y-4"><div className="flex items-center justify-between gap-2"><h2 className="text-xl font-extrabold text-navy">{editor.id?"Edit property draft":"New property draft"}</h2><button type="button" disabled={busy||photosBusy} className={button} onClick={()=>setEditor(null)}>Cancel</button></div>
              <fieldset disabled={busy||photosBusy} className="grid gap-3 sm:grid-cols-2">
                <label className="field-label sm:col-span-2">Property title<input required maxLength={180} value={editor.form.title} onChange={e=>change("title",e.target.value)}/></label>
                <label className="field-label">Housing type<select value={editor.form.housing_type} onChange={e=>change("housing_type",e.target.value)}>{["shared-room","studio","student-residence","apartment"].map(s=><option key={s} value={s}>{label(s)}</option>)}</select></label>
                <label className="field-label">Surface (m²)<input type="number" step=".01" min=".01" max="99999" value={editor.form.surface_m2} onChange={e=>change("surface_m2",e.target.value)}/></label>
                <label className="field-label">City<input required maxLength={120} value={editor.form.city} onChange={e=>change("city",e.target.value)}/></label><label className="field-label">Postal code<input required inputMode="numeric" pattern="[0-9]{5}" maxLength={5} value={editor.form.postal_code} onChange={e=>change("postal_code",e.target.value)}/></label>
                <label className="field-label sm:col-span-2">Exact address (private)<input maxLength={500} value={editor.form.exact_address} onChange={e=>change("exact_address",e.target.value)}/></label>
                {([["monthly_rent","Monthly rent (€)"],["security_deposit","Deposit (€)"],["agency_fee","Agency fee (€)"]] as const).map(([k,l])=><label key={k} className="field-label">{l}<input required={k==="monthly_rent"} type="number" min={k==="monthly_rent"?".01":"0"} max="99999999" step=".01" value={editor.form[k]} onChange={e=>change(k,e.target.value)}/></label>)}
                <p className="self-end text-xs text-slate-500">Enter 0 for no fee or no deposit. Both must be clear before review.</p>
                <label className="field-label">Available from<input type="date" value={editor.form.availability_date} onChange={e=>change("availability_date",e.target.value)}/></label>
                <label className="field-label">Availability note<input maxLength={250} placeholder="e.g. Immediately" value={editor.form.availability_note} onChange={e=>change("availability_note",e.target.value)}/></label>
                {([["furnished","Furnished"],["bills_included","Bills included"],["kitchen","Kitchen"],["proof_of_address","Proof of address"]] as const).map(([k,l])=><label key={k} className="field-label">{l}<select value={editor.form[k]} onChange={e=>change(k,e.target.value)}><option value="">Not specified</option><option value="true">Yes</option><option value="false">No</option></select></label>)}
                <label className="field-label sm:col-span-2">Description<textarea rows={4} maxLength={6000} placeholder="Describe the accommodation and facilities. Do not include private addresses, personal contact details or discriminatory conditions." value={editor.form.description} onChange={e=>change("description",e.target.value)}/></label>
                <label className="sm:col-span-2 flex items-start gap-2 text-sm text-slate-600"><input type="checkbox" checked={editor.form.occupancy_review_required} onChange={e=>change("occupancy_review_required",e.target.checked)}/>Occupancy restriction requires admin review. Do not clear this flag unless the restriction is removed or lawfully resolved.</label>
              </fieldset><button className={primary+" w-full"} disabled={busy||photosBusy}>{busy?"Saving…":"Save private draft"}</button></form>
            :active?<div className="space-y-4"><div className="flex flex-wrap justify-between gap-2"><h2 className="text-xl font-extrabold text-navy">{active.title}</h2><span className="rounded-full bg-sage/20 px-3 py-1 text-xs font-bold capitalize">{label(active.status)}</span></div>
              <p className="text-sm text-slate-600">{active.city} {active.postal_code} · €{active.monthly_rent}/month · Deposit {active.security_deposit===null?"not specified":"€"+active.security_deposit} · Fee {active.agency_fee===null?"not specified":"€"+active.agency_fee}</p>
              <p className="whitespace-pre-wrap break-words text-sm text-slate-600">{active.description||"No description yet."}</p>
              <div className="flex flex-wrap gap-2">{editable(active)&&<><button className={button} disabled={busy||photosBusy} onClick={()=>openEditor(active)}>Edit details</button><button className={primary} disabled={busy||photosBusy} onClick={()=>void status(active,"pending")}>Submit for review</button></>}{active.status==="published"&&<button className={primary} disabled={busy||photosBusy} onClick={()=>void status(active,"rented")}>Mark rented</button>}{!["rented","withdrawn","pending"].includes(active.status)&&<button className={button} disabled={busy||photosBusy} onClick={()=>void status(active,"withdrawn")}>Withdraw</button>}</div>
              {active.status==="pending"&&<p className="text-sm text-slate-600">This listing is frozen during review. Contact the administrator if it needs to be withdrawn.</p>}<PropertyPhotos key={active.id+active.status} propertyId={active.id} ownerId={userId} editable={editable(active)} onBusyChange={setPhotosBusy}/>
            </div>:<div className="rounded-xl bg-background p-8 text-center"><h2 className="text-xl font-bold text-navy">Manage a listing</h2><p className="mt-2 text-sm text-slate-600">Choose a property on the left or create a private draft.</p></div>}
          </section>
        </div>
      </>}
    </div>
    {current?.status==="verified"&&<EnquiryPanel mode="agent"/>}
  </main>;
}
