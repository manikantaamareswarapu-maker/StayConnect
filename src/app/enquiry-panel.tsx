"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { getSupabase, supabaseConfigured } from "../lib/supabase-browser";
import { outcomeLabels, rentalOutcome, reportReasons, type Outcome } from "../lib/rental-outcome";

type Mode="student"|"agent"|"admin";
type Enquiry = {id:string;property_id:string;channel:string;student_result:Outcome;agent_result:Outcome;created_at:string;properties:{title:string;city:string}|null};
type Report = {id:string;reason:keyof typeof reportReasons;status:string;created_at:string;properties:{title:string;city:string}|null};
type Result={key:string;enquiries:Enquiry[];reports:Report[];error:string};
const button="rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-navy hover:bg-slate-100 disabled:opacity-50";

export default function EnquiryPanel({mode}:{mode:Mode}) {
  const [session,setSession]=useState<{ready:boolean;id:string|null}>({ready:!supabaseConfigured,id:null});
  const [result,setResult]=useState<Result|null>(null);
  const [version,setVersion]=useState(0);
  const [statusFilter,setStatusFilter]=useState("all");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState<{id:string;message:string;error:boolean}|null>(null);
  useEffect(()=>{
    const client=getSupabase();if(!client)return;
    let active=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,current)=>{if(active)setSession({ready:true,id:current?.user.id??null});});
    return()=>{active=false;subscription.unsubscribe();};
  },[]);
  const key=(session.id??"guest")+":"+version+":"+mode;
  const current=result?.key===key?result:null;
  useEffect(()=>{
    const client=getSupabase();const userId=session.id;if(!client||!userId)return;
    let active=true;
    async function load(){
      if(mode==="admin"){
        const {data,error}=await client!.from("admin_memberships").select("user_id").eq("user_id",userId).maybeSingle();
        if(error||!data)throw new Error("Administrator access required.");
      }
      if(mode==="agent"){
        const {data,error}=await client!.from("agents").select("verification_status").eq("user_id",userId).maybeSingle();
        if(error||data?.verification_status!=="verified")throw new Error("Verified agent access required.");
      }
      const fields="id,property_id,channel,student_result,agent_result,created_at";
      const enquiryQuery= mode==="agent"
        ? client!.from("rental_enquiries").select(fields+",properties!inner(title,city,agent_id)").eq("properties.agent_id",userId)
        : client!.from("rental_enquiries").select(fields+",properties(title,city)");
      if(mode==="student")enquiryQuery.eq("student_id",userId);
      const enquiry=await enquiryQuery.order("created_at",{ascending:false}).limit(200);
      if(enquiry.error)throw enquiry.error;
      let reports:Report[]=[];
      if(mode!=="agent"){
        const query=client!.from("listing_reports").select("id,reason,status,created_at,properties(title,city)");
        if(mode==="student")query.eq("reporter_id",userId);
        const response=await query.order("created_at",{ascending:false}).limit(200);
        if(response.error)throw response.error;
        reports=(response.data??[]) as unknown as Report[];
      }
      if(active)setResult({key,enquiries:(enquiry.data??[]) as unknown as Enquiry[],reports,error:""});
    }
    void load().catch(()=>{if(active)setResult({key,enquiries:[],reports:[],error:"Unable to load records. Confirm your dashboard access and refresh."});});
    return()=>{active=false;};
  },[key,mode,session.id]);

  async function updateOutcome(item:Enquiry,value:Outcome){
    const client=getSupabase();const userId=session.id;
    if(!client||!userId||busy||mode==="admin")return;
    if(value==="signed"&&!window.confirm("Only confirm if you personally know that a rental lease was signed for this enquiry. Continue?"))return;
    setBusy(true);setNotice(null);
    try{
      const field=mode==="student"?"student_result":"agent_result";
      const {error}=await client.from("rental_enquiries").update({[field]:value}).eq("id",item.id).select("id").single();
      if(error)throw error;
      setNotice({id:userId,message:"Your own outcome was saved.",error:false});setVersion(v=>v+1);
    }catch{setNotice({id:userId,message:"Could not update outcome. Refresh and retry.",error:true});}
    finally{setBusy(false);}
  }

  async function reportAction(id:string,status:"resolved"|"dismissed"|"delete"){
    const client=getSupabase();const userId=session.id;
    if(!client||!userId||busy||mode==="agent")return;
    if(!window.confirm(status==="delete"?"Remove this report?":"Mark this report "+status+"? Listing moderation is separate."))return;
    setBusy(true);setNotice(null);
    try{
      const query=status==="delete"?client.from("listing_reports").delete():client.from("listing_reports").update({status});
      const {error}=await query.eq("id",id).select("id").single();
      if(error)throw error;
      setNotice({id:userId,message:"Report updated.",error:false});setVersion(v=>v+1);
    }catch{setNotice({id:userId,message:"Could not update report.",error:true});}
    finally{setBusy(false);}
  }

  async function removeEnquiry(item:Enquiry){
    const client=getSupabase();const userId=session.id;
    if(!client||!userId||busy||mode!=="student"||!window.confirm("Delete this enquiry and both reported outcomes?"))return;
    setBusy(true);setNotice(null);
    try{
      const {error}=await client.from("rental_enquiries").delete().eq("id",item.id).eq("student_id",userId).select("id").single();
      if(error)throw error;
      setNotice({id:userId,message:"Enquiry removed.",error:false});setVersion(v=>v+1);
    }catch{setNotice({id:userId,message:"Could not remove enquiry.",error:true});}
    finally{setBusy(false);}
  }
  const enquiries=current?.enquiries??[];
  const both=enquiries.filter(e=>e.student_result==="signed"&&e.agent_result==="signed").length;
  const filtered=enquiries.filter(e=>statusFilter==="all"||(statusFilter==="both"?(e.student_result==="signed"&&e.agent_result==="signed"):!(e.student_result==="signed"&&e.agent_result==="signed")));
  if(!supabaseConfigured)return null;
  return <section id="enquiries" className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-extrabold text-navy">{mode==="student"?"My rental enquiries":mode==="agent"?"Enquiries for my properties":"Pilot activity & safety reports"}</h2><p className="mt-2 text-sm text-slate-600">Opt-in records only. Contact and rental agreements take place outside Stay Connect.</p></div><button className={button} disabled={busy} onClick={()=>setVersion(v=>v+1)}>Refresh</button></div>
      {!session.ready?<p role="status" className="mt-5">Checking account…</p>:!session.id?<p className="mt-5 text-sm"><Link className="font-semibold text-navy underline" href="/#account">Sign in</Link> to access enquiry records.</p>:!current?<p role="status" className="mt-5">Loading records…</p>:current.error?<p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-900">{current.error}</p>:<>
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">{[["Recorded enquiries",enquiries.length],["Both report signed",both],["Other outcomes",enquiries.length-both]].map(([label,count])=><div key={label} className="rounded-xl bg-background p-4"><p className="text-xs font-semibold text-slate-600">{label}</p><p className="mt-1 text-2xl font-extrabold text-navy">{count}</p></div>)}</div>
        <p className="mt-2 text-xs text-slate-600">Showing up to 200 recent records. Matching confirmations are self-reported, not independently verified transactions or commissions.</p>
        {notice?.id===session.id&&<p role={notice.error?"alert":"status"} className={"mt-4 rounded-lg p-3 text-sm "+(notice.error?"bg-red-50 text-red-900":"bg-green-50 text-green-900")}>{notice.message}</p>}
        <label className="field-label mt-5 max-w-xs">Filter outcome<select value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}><option value="all">All enquiries</option><option value="both">Both report signed</option><option value="other">Other outcomes</option></select></label>
        {filtered.length===0&&<p className="mt-4 rounded-xl bg-background p-5 text-sm text-slate-600">No matching recorded enquiries.</p>}
        <div className="mt-4 space-y-3">{filtered.map(e=><article key={e.id} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold text-navy">{e.properties?.title??"Listing no longer publicly available"}</h3><span className="rounded-full bg-sage/20 px-3 py-1 text-xs font-bold">{rentalOutcome(e.student_result,e.agent_result)}</span></div>
          <p className="mt-1 text-xs text-slate-600">{e.properties?.city??""} · {e.channel} · {new Date(e.created_at).toLocaleDateString("en-GB")}</p>
          <p className="mt-2 break-all text-xs text-slate-600">Reference: <span className="font-mono">{e.id}</span></p>
          <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><p>Student: <strong>{outcomeLabels[e.student_result]}</strong></p><p>Agent: <strong>{outcomeLabels[e.agent_result]}</strong></p></div>
          {mode!=="admin"&&<div className="mt-3 flex flex-wrap gap-2"><button disabled={busy} className={button} onClick={()=>void updateOutcome(e,"signed")}>I confirm lease signed</button><button disabled={busy} className={button} onClick={()=>void updateOutcome(e,"not_signed")}>No lease signed</button><button disabled={busy} className={button} onClick={()=>void updateOutcome(e,"pending")}>Reset my outcome</button>{mode==="student"&&<button disabled={busy} className={button} onClick={()=>void removeEnquiry(e)}>Delete record</button>}</div>}
        </article>)}</div>
        {mode!=="agent"&&<div className="mt-8 border-t border-slate-200 pt-5"><h3 className="text-xl font-bold text-navy">{mode==="admin"?"Listing reports":"My listing reports"}</h3>{!current.reports.length&&<p className="mt-3 text-sm text-slate-600">No reports yet.</p>}{current.reports.map(r=><article key={r.id} className="mt-3 rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-bold text-navy">{r.properties?.title??"Unavailable listing"}</p><span className="text-xs font-semibold capitalize">{r.status}</span></div><p className="mt-2 text-sm">{reportReasons[r.reason]}</p><p className="mt-1 text-xs text-slate-600">{new Date(r.created_at).toLocaleDateString("en-GB")}</p><div className="mt-3 flex flex-wrap gap-2">{mode==="admin"&&r.status==="open"&&<><button className={button} disabled={busy} onClick={()=>void reportAction(r.id,"resolved")}>Mark resolved</button><button className={button} disabled={busy} onClick={()=>void reportAction(r.id,"dismissed")}>Dismiss</button></>}{mode==="student"&&<button className={button} disabled={busy} onClick={()=>void reportAction(r.id,"delete")}>Delete report</button>}</div></article>)}</div>}
      </>}
    </div>
  </section>;
}
