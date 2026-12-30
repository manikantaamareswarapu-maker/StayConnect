"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {getSupabase,supabaseConfigured} from "../../lib/supabase-browser";
import {notificationTitles,notificationDestination,notificationDescription,type Audience,type NotificationKind} from "../../lib/notifications";
import NewHomeAlerts from "./new-home-alerts";
import EmailAlerts from "./email-alerts";
import {useNotificationSession} from "../notification-bell";

type Notification={id:string;audience:Audience;kind:NotificationKind;created_at:string;read_at:string|null};
type Result={key:string;rows:Notification[];unread:number;error:string};
const button="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-navy hover:bg-slate-100 disabled:opacity-50";
export default function NotificationPage(){
  const session=useNotificationSession();
  const [audience,setAudience]=useState<"all"|Audience>("all");
  const [unreadOnly,setUnreadOnly]=useState(false);
  const [version,setVersion]=useState(0);
  const [result,setResult]=useState<Result|null>(null);
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState<{id:string;message:string;error:boolean}|null>(null);
  const key=(session.id??"guest")+":"+audience+":"+unreadOnly+":"+version;
  const current=result?.key===key?result:null;
  useEffect(()=>{
    const client=getSupabase();const userId=session.id;
    if(!client||!userId)return;
    let active=true;
    async function load(){
      const query=client!.from("notifications").select("id,audience,kind,created_at,read_at").eq("recipient_id",userId);
      if(audience!=="all")query.eq("audience",audience);
      if(unreadOnly)query.is("read_at",null);
      const [list,count]=await Promise.all([
        query.order("created_at",{ascending:false}).limit(100),
        client!.from("notifications").select("id",{count:"exact",head:true}).eq("recipient_id",userId).is("read_at",null)
      ]);
      if(!active)return;
      if(list.error||count.error){setResult({key,rows:[],unread:0,error:"Unable to load notifications. Refresh and retry."});return;}
      setResult({key,rows:(list.data??[]) as Notification[],unread:count.count??0,error:""});
    }
    void load().catch(()=>{if(active)setResult({key,rows:[],unread:0,error:"Unable to load notifications."});});
    const timer=window.setInterval(()=>{if(document.visibilityState==="visible")void load();},30000);
    return()=>{active=false;window.clearInterval(timer);};
  },[session.id,audience,unreadOnly,key]);

  async function change(id:string|null,action:"read"|"delete"){
    const client=getSupabase();const userId=session.id;if(!client||!userId||busy)return;
    if(action==="delete"&&!window.confirm("Remove this notification from your inbox?"))return;
    setBusy(true);setFeedback(null);
    try{
      const query=action==="read"?client.from("notifications").update({read_at:new Date().toISOString()}):client.from("notifications").delete();
      query.eq("recipient_id",userId);
      if(id)query.eq("id",id);
      if(action==="read")query.is("read_at",null);
      const {error}=await query;
      if(error)throw error;
      setFeedback({id:userId,message:action==="read"?"Read status saved.":"Notification removed.",error:false});
      setVersion(v=>v+1);
      window.dispatchEvent(new Event("stayconnect-notifications-updated"));
    }catch{setFeedback({id:userId,message:"Unable to update notifications. Try again.",error:true});}
    finally{setBusy(false);}
  }
  return <main className="min-h-screen bg-background pb-24"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4"><Link className="flex items-center gap-3 text-xl font-extrabold text-navy" href="/"><span className="brand-mark" aria-hidden="true"/>Stay Connect</Link><Link href="/account" className={button}>My account</Link></div></header>
    <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8">
      <h1 className="text-4xl font-extrabold tracking-tight text-navy">Notifications</h1><p className="mt-2 text-sm text-slate-600">Account updates, housing enquiries and listing activity, all in one place.</p>
      {!supabaseConfigured?<p className="mt-6 rounded-xl bg-white p-5">Database connection is not configured.</p>:!session.ready?<p role="status" className="mt-6">Checking session…</p>:!session.id?<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6"><p>Sign in to view your private notifications.</p><Link className="primary-button mt-4 inline-block" href="/account">Sign in</Link></div>:<>
        <NewHomeAlerts key={session.id} userId={session.id} defaultEnabled={session.studentDefault}/>
        <EmailAlerts key={"email-"+session.id} userId={session.id}/>
        <div className="mt-6 flex flex-wrap items-center gap-3"><span className="rounded-full bg-sage/20 px-4 py-2 text-sm font-bold text-navy">{current&&!current.error?current.unread:"—"} unread</span><button className={button} disabled={busy||!current||!!current.error||current.unread===0} onClick={()=>void change(null,"read")}>Mark all as read</button><button className={button} disabled={busy} onClick={()=>setVersion(v=>v+1)}>Refresh</button></div>
        <div className="mt-5 flex flex-wrap items-center gap-3"><label className="field-label">Category<select value={audience} onChange={e=>setAudience(e.target.value as "all"|Audience)}><option value="all">All activity</option><option value="student">Student</option><option value="agent">Agent</option><option value="admin">Admin</option></select></label><label className="mt-2 flex items-center gap-2 text-sm font-semibold text-navy"><input type="checkbox" checked={unreadOnly} onChange={e=>setUnreadOnly(e.target.checked)}/>Unread only</label></div>
        {feedback?.id===session.id&&<p role={feedback.error?"alert":"status"} className={"mt-4 rounded-lg p-3 text-sm "+(feedback.error?"bg-red-50 text-red-900":"bg-green-50 text-green-900")}>{feedback.message}</p>}
        {!current?<p role="status" className="mt-6">Loading notifications…</p>:current.error?<p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-900">{current.error}</p>:current.rows.length===0?<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center"><h2 className="text-xl font-bold text-navy">You’re all caught up</h2><p className="mt-2 text-sm text-slate-600">New activity will appear here. Previously completed actions are not backfilled.</p></div>:<div className="mt-6 space-y-3">{current.rows.map(n=><article key={n.id} className={"rounded-2xl border p-5 "+(n.read_at?"border-slate-200 bg-white":"border-sage bg-green-50/50")}><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs font-bold uppercase tracking-wide text-[#466b58]">{n.audience}{!n.read_at?" · Unread":""}</p><time className="text-xs text-slate-600" dateTime={n.created_at}>{new Date(n.created_at).toLocaleString("en-GB")}</time></div><h2 className="mt-2 text-lg font-bold text-navy">{notificationTitles[n.kind]??"New activity"}</h2><p className="mt-1 text-sm text-slate-600">{notificationDescription(n.kind)}</p><div className="mt-4 flex flex-wrap gap-2"><Link className={button} href={notificationDestination(n.audience,n.kind)}>{n.kind==="new_home"?"Browse homes":"View dashboard"}</Link>{!n.read_at&&<button className={button} disabled={busy} onClick={()=>void change(n.id,"read")}>Mark read</button>}<button className={button} disabled={busy} onClick={()=>void change(n.id,"delete")}>Remove</button></div></article>)}</div>}
        <p className="mt-6 text-xs text-slate-600">Showing up to 100 recent matching alerts. The inbox refreshes every 30 seconds while open. Optional email alerts use your verified email address when the delivery service is active. No SMS or push messages are sent.</p>
      </>}
    </div>
  </main>;
}
