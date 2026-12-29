"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {getSupabase} from "../lib/supabase-browser";

export function useNotificationSession(){
  const [session,setSession]=useState<{ready:boolean;id:string|null;studentDefault:boolean}>({ready:false,id:null,studentDefault:false});
  useEffect(()=>{
    const client=getSupabase();
    if(!client)return;
    let active=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,current)=>{
      if(active)setSession({ready:true,id:current?.user.id??null,studentDefault:current?.user.user_metadata?.account_intent==="student"});
    });
    return()=>{active=false;subscription.unsubscribe();};
  },[]);
  return session;
}

export default function NotificationBell(){
  const session=useNotificationSession();
  const [count,setCount]=useState<{id:string;value:number}|null>(null);
  useEffect(()=>{
    const client=getSupabase();const userId=session.id;if(!client||!userId)return;
    let active=true;
    async function refresh(){
      const {count,error}=await client!.from("notifications").select("id",{count:"exact",head:true}).eq("recipient_id",userId).is("read_at",null);
      if(active){if(error)setCount(null);else setCount({id:userId!,value:count??0});}
    }
    const onVisible=()=>{if(document.visibilityState==="visible")void refresh();};
    void refresh();
    const timer=window.setInterval(onVisible,30000);
    window.addEventListener("stayconnect-notifications-updated",onVisible);
    document.addEventListener("visibilitychange",onVisible);
    return()=>{active=false;window.clearInterval(timer);window.removeEventListener("stayconnect-notifications-updated",onVisible);document.removeEventListener("visibilitychange",onVisible);};
  },[session.id]);
  if(!session.id)return null;
  const unread=count?.id===session.id?count.value:0;
  return <Link href="/notifications" aria-label={"Notifications"+(unread?" ("+unread+" unread)":"")} className="fixed bottom-4 right-4 z-40 flex min-h-12 items-center gap-2 rounded-full border border-white/30 bg-navy px-4 py-3 text-sm font-bold text-white shadow-xl hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-coral">
    <span aria-hidden="true">🔔</span><span className="hidden sm:inline">Notifications</span>{unread>0&&<span className="rounded-full bg-coral px-2 py-0.5 text-xs font-extrabold text-navy">{unread>99?"99+":unread}</span>}
  </Link>;
}
