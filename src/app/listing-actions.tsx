"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { getSupabase } from "../lib/supabase-browser";
import { reportReasons } from "../lib/rental-outcome";

const button = "rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-navy hover:bg-slate-100 disabled:opacity-50";
export default function ListingActions({propertyId,userId,phone,title}:{propertyId:string;userId:string;phone:string|null;title:string}) {
  const [channel,setChannel]=useState("whatsapp");
  const [reason,setReason]=useState<keyof typeof reportReasons>("incorrect_details");
  const [busy,setBusy]=useState(false);
  const [reference,setReference]=useState("");
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  async function record(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const client=getSupabase(); if(!client||busy)return;
    setBusy(true);setError("");setMessage("");
    try {
      const current=await client.from("rental_enquiries").select("id").eq("student_id",userId).eq("property_id",propertyId).maybeSingle();
      if(current.error)throw current.error;
      if(current.data){setReference(current.data.id);setMessage("Your enquiry already exists. Share its reference with the agent.");return;}
      const {data,error}=await client.from("rental_enquiries").insert({student_id:userId,property_id:propertyId,channel}).select("id").single();
      if(error)throw error;
      setReference(data.id);setMessage("Enquiry recorded. It does not send a message or reserve a home.");
    } catch {setError("Could not record this enquiry. The home may no longer be available, or you may be its listing agent.");}
    finally{setBusy(false);}
  }
  async function submitReport(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();const client=getSupabase();if(!client||busy)return;
    setBusy(true);setMessage("");setError("");
    try{
      const {error}=await client.from("listing_reports").insert({reporter_id:userId,property_id:propertyId,reason});
      if(error){if(error.code==="23505"){setMessage("You already filed a report on this listing. Check your student dashboard.");return;}throw error;}
      setMessage("Report submitted for administrator review.");
    }catch{setError("Could not submit the report. Refresh and try again.");}
    finally{setBusy(false);}
  }
  return <div className="mt-4 border-t border-slate-100 pt-3 space-y-3">
    <details className="rounded-xl bg-background p-3"><summary className="cursor-pointer text-sm font-semibold text-navy">Record an enquiry (optional)</summary>
      <p className="mt-2 text-xs leading-5 text-slate-600">Share a reference with this listing agent to follow up later. The agent and platform administrator can view this record. No phone number, email or payment is collected here.</p>
      <form className="mt-3 space-y-2" onSubmit={record}>
        <label className="field-label">Contact method<select value={channel} onChange={e=>setChannel(e.target.value)}><option value="whatsapp">WhatsApp</option><option value="phone">Telephone</option><option value="other">Other</option></select></label>
        <button className={button} disabled={busy}>Record enquiry</button>
      </form>
      {reference&&<div className="mt-3 rounded-xl bg-white p-3 text-xs"><p className="font-semibold text-navy">Enquiry reference</p><p className="mt-1 break-all font-mono">{reference}</p><div className="mt-2 flex flex-wrap gap-2"><button type="button" className={button} onClick={()=>void navigator.clipboard.writeText(reference).then(()=>setMessage("Reference copied.")).catch(()=>setError("Copy the reference manually."))}>Copy</button>{phone&&<a href={"https://wa.me/"+phone.slice(1)+"?text="+encodeURIComponent("Hello, I found "+title+" on Stay Connect. My enquiry reference is "+reference+". Is it available?")} rel="noopener noreferrer" target="_blank" className={button}>Open WhatsApp with reference</a>}</div><Link href="/student#enquiries" className="mt-2 inline-block font-semibold underline">View my enquiries</Link></div>}
    </details>
    <details><summary className="cursor-pointer text-xs font-semibold text-navy underline">Report a listing</summary><form onSubmit={submitReport} className="mt-3 space-y-2"><label className="field-label">Reason<select value={reason} onChange={e=>setReason(e.target.value as keyof typeof reportReasons)}>{Object.entries(reportReasons).map(([v,label])=><option key={v} value={v}>{label}</option>)}</select></label><p className="text-xs text-slate-600">Reports are visible to you and administrators, not the agent. Do not send sensitive documents.</p><button disabled={busy} className={button}>Submit report</button></form></details>
    {message&&<p role="status" className="rounded-lg bg-green-50 p-2 text-xs text-green-900">{message}</p>}
    {error&&<p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-900">{error}</p>}
  </div>;
}
