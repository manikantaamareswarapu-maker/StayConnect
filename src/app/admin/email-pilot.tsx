"use client";
import {useState} from "react";
import {getSupabase} from "../../lib/supabase-browser";

export default function EmailPilot(){
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [failed,setFailed]=useState(false);
  async function send(){
    const client=getSupabase();if(!client||busy)return;
    setBusy(true);setMessage("");setFailed(false);
    try{
      const {data,error}=await client.functions.invoke("test-notification-email",{body:{}});
      if(error){
        let detail="Could not send the test email. Check your connection and sign in again.";
        if(error.context instanceof Response){
          try{const response=await error.context.json();if(typeof response.error==="string")detail=response.error;}catch{/* use fallback */}
        }
        setFailed(true);setMessage(detail);return;
      }
      if(data?.status!=="accepted"){setFailed(true);setMessage("Provider acceptance could not be verified.");return;}
      setMessage("Resend accepted your test email. Check your inbox and spam folder.");
    }catch{setFailed(true);setMessage("Unable to complete the test. Try signing in again.");}
    finally{setBusy(false);}
  }
  return <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold text-navy">Email delivery test</h2><p className="mt-1 text-sm text-slate-600">Send a manual test to the configured Resend account email. No student or agent emails are sent.</p><button type="button" disabled={busy} onClick={()=>void send()} className="mt-3 rounded-xl bg-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-50">{busy?"Sending…":"Send test email"}</button>{message&&<p role={failed?"alert":"status"} className={"mt-3 rounded-lg p-3 text-sm "+(failed?"bg-red-50 text-red-900":"bg-emerald-50 text-emerald-900")}>{message}</p>}</section>;
}
