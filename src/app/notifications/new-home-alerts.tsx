"use client";
import {useEffect,useState} from "react";
import {getSupabase} from "../../lib/supabase-browser";

type Preference={enabled:boolean;exists:boolean};
export default function NewHomeAlerts({userId,defaultEnabled}:{userId:string;defaultEnabled:boolean}){
  const [preference,setPreference]=useState<Preference|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  useEffect(()=>{
    const client=getSupabase();if(!client)return;
    let active=true;
    async function load(){
      const {data,error}=await client!.from("student_listing_alert_preferences").select("enabled").eq("user_id",userId).maybeSingle();
      if(!active)return;
      if(error){setError("Could not load preferences. Refresh the page to retry.");return;}
      setPreference({enabled:data?.enabled??defaultEnabled,exists:!!data});
    }
    void load().catch(()=>{if(active)setError("Could not load preferences. Refresh the page to retry.");});
    return()=>{active=false;};
  },[userId,defaultEnabled]);
  async function save(enabled:boolean){
    const client=getSupabase();if(!client||!preference||busy)return;
    setBusy(true);setError("");
    try{
      const result=preference.exists
        ?await client.from("student_listing_alert_preferences").update({enabled}).eq("user_id",userId).select("enabled").single()
        :await client.from("student_listing_alert_preferences").insert({user_id:userId,enabled}).select("enabled").single();
      if(result.error)throw result.error;
      setPreference({enabled:result.data.enabled,exists:true});
    }catch{setError("Could not save your preference. Refresh and try again.");}
    finally{setBusy(false);}
  }
  return <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
    <label className="flex items-center gap-3 font-bold text-navy"><input type="checkbox" className="h-5 w-5 accent-[#466b58]" checked={preference?.enabled??false} disabled={!preference||busy} onChange={e=>void save(e.target.checked)}/>New home alerts</label>
    <p className="mt-2 text-sm text-slate-600">Get in-app alerts when newly approved homes are published. Turning this off keeps your other notifications active.</p>
    {!preference&&!error&&<p role="status" className="mt-2 text-xs text-slate-600">Loading preference…</p>}
    {error&&<p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
  </section>;
}
