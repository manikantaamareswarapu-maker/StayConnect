"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {getSupabase,supabaseConfigured} from "../../lib/supabase-browser";
export default function ResetPasswordPage(){
  const [session,setSession]=useState<{ready:boolean;id:string|null}>({ready:!supabaseConfigured,id:null});
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const [error,setError]=useState("");
  useEffect(()=>{
    const client=getSupabase();if(!client)return;let active=true;
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,current)=>{if(active)setSession({ready:true,id:current?.user.id??null});});
    return()=>{active=false;subscription.unsubscribe();};
  },[]);
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();const client=getSupabase();if(!client||busy)return;
    setBusy(true);setError("");setNotice("");
    try{
      if(session.id){
        if(password.length<12||password!==confirm)throw new Error("Enter matching passwords with at least 12 characters.");
        const {error}=await client.auth.updateUser({password});
        if(error)throw error;
        setPassword("");setConfirm("");setNotice("Password updated. Return to your account.");
      }else{
        const {error}=await client.auth.resetPasswordForEmail(email.trim(),{redirectTo:window.location.origin+"/reset-password"});
        if(error)throw error;
        setNotice("If the account exists and email delivery is configured, a password reset link will be sent. Check your inbox and spam folder.");
      }
    }catch(e){setError(e instanceof Error?e.message:"Unable to complete this request. Try again later.");}
    finally{setBusy(false);}
  }
  return <main className="min-h-screen bg-background px-5 py-10"><div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-6 sm:p-9">
    <Link href="/" className="flex items-center gap-3 text-xl font-extrabold text-navy"><span className="brand-mark" aria-hidden="true"/>Stay Connect</Link>
    <h1 className="mt-7 text-3xl font-extrabold text-navy">{session.id?"Set a new password":"Reset your password"}</h1>
    {!supabaseConfigured?<p className="mt-4 text-sm">Account access is not configured.</p>:!session.ready?<p role="status" className="mt-4">Checking session…</p>:<form onSubmit={submit} className="mt-5 space-y-4">
      {session.id?<><label className="field-label">New password<input required type="password" autoComplete="new-password" minLength={12} value={password} onChange={e=>setPassword(e.target.value)}/></label><label className="field-label">Confirm new password<input required type="password" autoComplete="new-password" minLength={12} value={confirm} onChange={e=>setConfirm(e.target.value)}/></label></>:<><p className="text-sm text-slate-600">Enter your email address to request a secure reset link.</p><label className="field-label">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label></>}
      <button disabled={busy} className="primary-button w-full disabled:opacity-50">{busy?"Please wait…":session.id?"Update password":"Send reset link"}</button>
    </form>}
    {notice&&<p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-900">{notice}</p>}
    {error&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">{error}</p>}
    <Link href="/account" className="mt-5 inline-block text-sm font-bold text-navy underline">Back to account</Link>
  </div></main>;
}
