"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, supabaseConfigured } from "../lib/supabase-browser";

type Agent = { business_name: string; business_phone: string; verification_status: string };
type PropertySummary = { id: string; title: string; status: string };
type AccountData = { userId: string; admin: boolean; agent: Agent | null; name: string; properties: PropertySummary[] };

export default function AccountPanel() {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(!supabaseConfigured);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [intent, setIntent] = useState("student");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [account, setAccount] = useState<AccountData | null>(null);
  const [business, setBusiness] = useState("");
  const [phone, setPhone] = useState("");
  const [siret, setSiret] = useState("");
  const [authorization, setAuthorization] = useState("");
  const [reload, setReload] = useState(0);
  const previousUser = useRef<string|null>(null);
  const currentAccount = account?.userId === user?.id ? account : null;

  useEffect(() => {
    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const next = session?.user ?? null;
      if (previousUser.current !== next?.id && previousUser.current !== null) {
        setAccount(null); setName(""); setEmail(""); setPassword(""); setBusiness(""); setPhone(""); setSiret(""); setAuthorization(""); setMessage(""); setErrorMessage("");
      }
      previousUser.current = next?.id ?? null;
      setUser(next); setReady(true);
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!user) return;
    const supabase = getSupabase();
    if (!supabase) return;
    let active = true;
    void Promise.all([
      supabase.from("agents").select("business_name,business_phone,verification_status").eq("user_id",user.id).maybeSingle(),
      supabase.from("profiles").select("display_name").eq("id",user.id).maybeSingle(),
      supabase.from("properties").select("id,title,status").eq("agent_id",user.id).order("created_at",{ascending:false}),
      supabase.from("agent_verification_details").select("siret,authorization_reference").eq("agent_id",user.id).maybeSingle(),
      supabase.from("admin_memberships").select("user_id").eq("user_id",user.id).maybeSingle()
    ]).then(([agent,profile,properties,details,admin]) => {
      if (!active) return;
      const failure = agent.error || profile.error || properties.error || details.error || admin.error;
      if (failure) { setErrorMessage(failure.message); return; }
      setAccount({userId:user.id,admin:!!admin.data,agent:agent.data,name:profile.data?.display_name || String(user.user_metadata?.display_name ?? ""),properties:properties.data ?? []});
      setName(profile.data?.display_name || String(user.user_metadata?.display_name ?? ""));
      setBusiness(agent.data?.business_name ?? "");
      setPhone(agent.data?.business_phone ?? "");
      setSiret(details.data?.siret ?? "");
      setAuthorization(details.data?.authorization_reference ?? "");
    });
    return () => { active = false; };
  }, [user, reload]);

  async function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = getSupabase();
    if (!supabase) return;
    setBusy(true); setMessage(""); setErrorMessage("");
    try {
      if (mode === "signup") {
        const { data,error } = await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:name.trim(),account_intent:intent},emailRedirectTo:window.location.origin+"/account"}});
        if (error) throw error;
        setMessage(data.session ? "Account created. Complete your profile below." : "Check your email for a confirmation link, then return to sign in.");
      } else {
        const {error} = await supabase.auth.signInWithPassword({email:email.trim(),password});
        if (error) throw error;
        setMessage("Signed in successfully.");
      }
      setPassword("");
    } catch (error) { setErrorMessage(error instanceof Error ? error.message : "Unable to authenticate. Try again."); }
    finally { setBusy(false); }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase=getSupabase();
    if (!supabase||!user) return;
    setBusy(true); setErrorMessage(""); setMessage("");
    const existing=await supabase.from("profiles").select("id").eq("id",user.id).maybeSingle();
    const result=existing.error?existing:existing.data?await supabase.from("profiles").update({display_name:name.trim()}).eq("id",user.id).select("id").single():await supabase.from("profiles").insert({id:user.id,display_name:name.trim()});
    const {error}=result;
    if(error) setErrorMessage(error.message); else {setMessage("Profile saved.");setReload(n=>n+1);}
    setBusy(false);
  }

  async function applyAgent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase=getSupabase();
    if (!supabase||!user||!currentAccount) return;
    setBusy(true); setMessage("");setErrorMessage("");
    const values={business_name:business.trim(),business_phone:phone.trim()};
    try {
      const result=currentAccount.agent
        ? await supabase.from("agents").update({...values,verification_status:"pending"}).eq("user_id",user.id).select("user_id").single()
        : await supabase.from("agents").insert({...values,user_id:user.id}).select("user_id").single();
      if(result.error) throw result.error;
      const details={siret:siret.trim()||null,authorization_reference:authorization.trim()||null};
      const current=await supabase.from("agent_verification_details").select("agent_id").eq("agent_id",user.id).maybeSingle();
      if(current.error) throw current.error;
      const {error}=current.data?await supabase.from("agent_verification_details").update(details).eq("agent_id",user.id).select("agent_id").single():await supabase.from("agent_verification_details").insert({...details,agent_id:user.id});
      if(error) throw error;
      setMessage("Application saved. Your professional authorization must be reviewed before you can list homes.");
    } catch(error) {
      setErrorMessage(error instanceof Error ? error.message : "Could not finish saving the application. Refresh and retry if details were partially saved.");
    } finally {setBusy(false);setReload(n=>n+1);}
  }

  async function resendConfirmation() {
    const client=getSupabase(); if(!client||busy)return;
    if(!email.trim()||!/^.+@.+\..+$/.test(email.trim())){setErrorMessage("Enter your email in the form first.");return;}
    setBusy(true);setMessage("");setErrorMessage("");
    try{
      const {error}=await client.auth.resend({type:"signup",email:email.trim(),options:{emailRedirectTo:window.location.origin+"/account"}});
      if(error)throw error;
      setMessage("If confirmation is pending and configured, a new link will be sent. Check your inbox and spam.");
    }catch{setErrorMessage("Could not request a new confirmation email. Wait and try again.");}
    finally{setBusy(false);}
  }

  async function signOut() {
    const supabase=getSupabase();
    if(!supabase) return;
    const {error}=await supabase.auth.signOut();
    if(error) setErrorMessage(error.message);
    else {setAccount(null);setName("");setEmail("");setPassword("");setBusiness("");setPhone("");setSiret("");setAuthorization("");setMessage("Signed out.");setErrorMessage("");}
  }

  return <section id="account" className="bg-white px-5 py-16 sm:px-8">
    <div className="mx-auto max-w-7xl grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
      <div>
        <h2 className="text-4xl font-extrabold tracking-tight text-navy">Your StayConnect account</h2>
        <p className="mt-4 max-w-md text-slate-600 leading-relaxed">Students can browse without an account. Create one to manage your profile, or apply as a professional housing agent.</p>
        <p className="mt-5 text-sm text-slate-600">Email verification is required when configured by Supabase. Agent authorization is reviewed separately.</p>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-background p-6 sm:p-8">
        {!supabaseConfigured ? <p className="text-sm text-slate-600">Account access is not configured in this environment. Add the Supabase public connection values and restart the app.</p> : !ready ? <p role="status">Checking your session…</p> : !user ? <>
          <div className="flex gap-2 rounded-xl bg-white p-1">
            <button type="button" aria-pressed={mode==="signin"} onClick={()=>{setMode("signin");setMessage("");setErrorMessage("");}} className={"flex-1 rounded-lg px-4 py-3 font-semibold "+(mode==="signin"?"bg-navy text-white":"text-navy")}>Sign in</button>
            <button type="button" aria-pressed={mode==="signup"} onClick={()=>{setMode("signup");setMessage("");setErrorMessage("");}} className={"flex-1 rounded-lg px-4 py-3 font-semibold "+(mode==="signup"?"bg-navy text-white":"text-navy")}>Create account</button>
          </div>
          <form onSubmit={authenticate} className="mt-5 space-y-4">
            {mode==="signup"&&<><label className="field-label">I&apos;m joining as<select value={intent} onChange={e=>setIntent(e.target.value)}><option value="student">Student</option><option value="agent">Property agent</option></select></label><label className="field-label">Full name<input required maxLength={120} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label></>}
            <label className="field-label">Email<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
            <label className="field-label">Password<input required type="password" minLength={mode==="signup"?12:1} autoComplete={mode==="signup"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)}/></label>
            {mode==="signup"&&<p className="text-xs text-slate-600">Choose a unique password with at least 12 characters.</p>}
            {mode==="signup" && <p className="text-sm leading-6 text-slate-600">Before creating an account, read our <Link className="font-semibold text-navy underline" href="/legal">pilot terms and privacy information</Link>. Public onboarding is not yet open.</p>}
            <button className="primary-button w-full disabled:opacity-50" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account":"Sign in"}</button>
          </form>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold text-navy"><Link href="/reset-password" className="underline">Forgot password?</Link><button type="button" disabled={busy} onClick={()=>void resendConfirmation()} className="underline disabled:opacity-50">Resend confirmation email</button></div>
        </>:<>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-bold text-navy">Signed in</p><p className="text-sm text-slate-600 break-all">{user.email}</p></div><button className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-navy" onClick={signOut}>Sign out</button></div>
          <Link href="/notifications" className="mt-3 block text-sm font-semibold text-navy underline">Notifications</Link>
          <Link href="/reset-password" className="mt-3 block text-sm font-semibold text-navy underline">Change password</Link>
          <Link href="/student" className="primary-button mt-4 mr-3 inline-block">Open student dashboard</Link>
          {currentAccount?.admin&&<Link href="/admin" className="primary-button mt-4 inline-block">Open admin dashboard</Link>}
          <form onSubmit={saveProfile} className="mt-5 space-y-3"><label className="field-label">Display name<input value={name} required maxLength={120} onChange={e=>setName(e.target.value)}/></label><button disabled={busy} className="rounded-xl bg-navy px-4 py-2 font-semibold text-white">Save profile</button></form>
          {currentAccount&&<div className="mt-6 border-t border-slate-200 pt-5">
            <h3 className="text-lg font-extrabold text-navy">Agent access</h3>
            {currentAccount.agent&&<p className="mt-2 text-sm"><strong>Status:</strong> {currentAccount.agent.verification_status}</p>}
            {(!currentAccount.agent || ["pending","rejected"].includes(currentAccount.agent.verification_status))&&<form onSubmit={applyAgent} className="mt-4 space-y-3">
              <p className="text-sm text-slate-600">Only authorized rental professionals may publish listings. Do not upload personal identity documents here.</p>
              <label className="field-label">Business name<input required maxLength={180} value={business} onChange={e=>setBusiness(e.target.value)}/></label>
              <label className="field-label">Business phone<input required type="tel" minLength={6} maxLength={32} value={phone} onChange={e=>setPhone(e.target.value)}/></label>
              <label className="field-label">SIRET (optional)<input inputMode="numeric" pattern="[0-9]{14}" maxLength={14} placeholder="14 digits, if available" aria-describedby="siret-help" value={siret} onChange={e=>setSiret(e.target.value)}/><span id="siret-help" className="mt-1 block text-xs font-normal text-slate-600">You can leave this blank during the pilot. Professional authorization must still be reviewed before listing homes.</span></label>
              <label className="field-label">Professional authorization reference<input required maxLength={250} value={authorization} onChange={e=>setAuthorization(e.target.value)}/></label>
              <button disabled={busy} className="primary-button w-full disabled:opacity-50">Submit verification request</button>
            </form>}
            {currentAccount.agent?.verification_status==="verified"&&<><Link href="/agent" className="primary-button mt-4 inline-block">Open agent dashboard</Link><Link href="/#agents" className="ml-3 text-sm font-bold text-navy underline">Import a property</Link><button type="button" onClick={()=>setReload(n=>n+1)} className="ml-3 text-sm font-bold text-navy underline">Refresh listings</button><ul className="mt-4 space-y-2">{currentAccount.properties.map(p=><li key={p.id} className="rounded-lg bg-white p-3 text-sm"><strong>{p.title}</strong> · {p.status}</li>)}</ul></>}
          </div>}
        </>}
        {message&&<p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-900">{message}</p>}
        {errorMessage&&<p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">{errorMessage}</p>}
      </div>
    </div>
  </section>;
}
