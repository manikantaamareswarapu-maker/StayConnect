"use client";
import {useEffect,useState} from "react";
import {getSupabase} from "../../lib/supabase-browser";

type Preference={enabled:boolean;exists:boolean};
export default function EmailAlerts({userId}:{userId:string}){
  const [preference,setPreference]=useState<Preference|null>(null);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  useEffect(()=>{
    const client=getSupabase();if(!client)return;
    let active=true;
    async function load(){
      const {data,error}=await client!.from("notification_email_preferences").select("enabled").eq("user_id",userId).maybeSingle();
      if(!active)return;
      if(error){setMessage("Could not load email settings. Refresh and retry.");return;}
      setPreference({enabled:data?.enabled??false,exists:!!data});
    }
    void load().catch(()=>{if(active)setMessage("Could not load email settings.");});
    return()=>{active=false;};
  },[userId]);
  async function save(enabled:boolean){
    const client=getSupabase();if(!client||!preference||busy)return;
    setBusy(true);setMessage("");
    try{
      const result=preference.exists
        ?await client.from("notification_email_preferences").update({enabled}).eq("user_id",userId).select("enabled").single()
        :await client.from("notification_email_preferences").insert({user_id:userId,enabled}).select("enabled").single();
      if(result.error)throw result.error;
      setPreference({enabled:result.data.enabled,exists:true});
      setMessage(enabled?"Email preference saved. Delivery requires the email service to be active.":"Email alerts turned off.");
    }catch{setMessage("Could not save your preference. Refresh and retry.");}
    finally{setBusy(false);}
  }
  return <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
    <label className="flex items-center gap-3 font-bold text-navy"><input type="checkbox" className="h-5 w-5 accent-[#466b58]" checked={preference?.enabled??false} disabled={!preference||busy} onChange={e=>void save(e.target.checked)}/>Email notifications</label>
    <p className="mt-2 text-sm text-slate-600">Receive activity alerts at your verified account email once email delivery is configured. You can turn these off at any time; in-app notifications stay active.</p>
    {!preference&&!message&&<p role="status" className="mt-2 text-xs text-slate-600">Loading preference…</p>}
    {message&&<p role="status" className="mt-2 text-sm text-navy">{message}</p>}
  </section>;
}
