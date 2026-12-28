"use client";

import Link from "next/link";
import { useState } from "react";
import { getSupabase, supabaseConfigured } from "../lib/supabase-browser";
import { parseWhatsAppListing, type ListingDraft } from "../lib/whatsapp-listing";

const example = "SHARING ROOM AVAILABLE\nRent: 350€ / month\nDeposit: No\nAddress: 10 rue Exemple, 95000 Cergy, France\nCheck-in: Immediately\nDomicile: Provided\nAll bills and charges included\nFully furnished\nKitchen available\nAgency fees applicable";

export default function AgentImport() {
  const [text, setText] = useState("");
  const [draft, setDraft] = useState<ListingDraft | null>(null);
  const [downloaded, setDownloaded] = useState(false);
  const [saving,setSaving]=useState(false);
  const [saveMessage,setSaveMessage]=useState("");
  const [savedId,setSavedId]=useState<string|null>(null);
  const [addressSaved,setAddressSaved]=useState(false);

  async function saveDraft() {
    const supabase=getSupabase();
    if(!supabase||!draft)return;
    if(!draft.title?.trim()||!draft.type||!draft.city?.trim()||!draft.postalCode?.match(/^\d{5}$/)||draft.rentEuros===null||draft.rentEuros<=0){
      setSaveMessage("Complete the title, housing type, city, five-digit postal code and positive monthly rent first.");return;
    }
    setSaving(true);setSaveMessage("");
    try {
      const {data:{user},error:authError}=await supabase.auth.getUser();
      if(authError||!user){setSaveMessage("Please sign in as an approved agent first.");return;}
      const {data:agent,error:agentError}=await supabase.from("agents").select("verification_status").eq("user_id",user.id).maybeSingle();
      if(agentError||agent?.verification_status!=="verified"){setSaveMessage("Your professional agent account must be verified before you can save a listing.");return;}
      let id=savedId;
      if(!id){
        const {data,error}=await supabase.from("properties").insert({
          agent_id:user.id,title:draft.title.trim(),housing_type:draft.type,city:draft.city.trim(),postal_code:draft.postalCode,
          monthly_rent:draft.rentEuros,security_deposit:draft.depositEuros,agency_fee:draft.agencyFees==="none"?0:draft.agencyFeeEuros,
          bills_included:draft.billsIncluded,furnished:draft.furnished,kitchen:draft.kitchen,proof_of_address:draft.proofOfAddress,
          availability_note:draft.availability,occupancy_review_required:draft.requiresOccupancyReview,status:"draft"
        }).select("id").single();
        if(error||!data){setSaveMessage("Unable to save draft: "+(error?.message??"No property ID returned."));return;}
        id=data.id as string;setSavedId(id);
      }
      if(draft.address&&!addressSaved){
        const {error}=await supabase.from("property_private_details").insert({property_id:id,exact_address:draft.address});
        if(error){setSaveMessage("The property draft was saved, but its private address was not. Retry to save the address. "+error.message);return;}
        setAddressSaved(true);
      }
      setSaveMessage("Draft saved in StayConnect. It is not published. Open the agent dashboard to complete the listing, add photos and submit for review.");
    } catch {setSaveMessage("Could not save your draft. Check your connection and try again.");}
    finally{setSaving(false);}
  }
  function edit<K extends keyof ListingDraft>(key: K, value: ListingDraft[K]) {
    setDraft(old=>old?{...old,[key]:value}:old);
    setDownloaded(false);
    if(!savedId)setSaveMessage("");
  }
  function download() {
    if (!draft) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify({...draft,status:"draft"},null,2)],{type:"application/json"}));
    const a = document.createElement("a");
    a.href=url;
    a.download="stayconnect-listing-draft.json";
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  }
  const numeric = (value:string) => value === "" ? null : Number(value);
  return <section id="agents" className="bg-navy px-5 py-16 text-white sm:px-8 lg:py-20">
    <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.8fr_1.2fr]">
      <div>
        <p className="font-semibold text-[#d3e6dc]">For property agents</p>
        <h2 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">From WhatsApp to a listing, in seconds.</h2>
        <p className="mt-5 max-w-lg text-lg leading-relaxed text-slate-200">Paste the same advertisement you already share with students. StayConnect extracts the details into a reviewable draft.</p>
        <ul className="mt-7 space-y-3 text-sm text-slate-200"><li>✓ No platform fee during the pilot</li><li>✓ Review and correct extracted property information</li><li>✓ Agent authorization and listing approval before publication</li></ul>
        <p className="mt-7 text-sm text-slate-300">Text extraction runs locally in your browser. Saving a draft requires a verified account and never publishes it automatically.</p>
      </div>
      <div className="rounded-3xl bg-white p-5 text-slate-700 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-xl font-extrabold text-navy">Import a property</h3><button className="text-sm font-bold text-navy underline" onClick={()=>{setText(example);setDraft(null);setDownloaded(false);setSavedId(null);setAddressSaved(false);setSaveMessage("");}}>Use fictional example</button></div>
        <label className="field-label mt-5">Paste advertisement<textarea rows={7} maxLength={12000} value={text} onChange={e=>{setText(e.target.value);setDraft(null);setDownloaded(false);setSavedId(null);setAddressSaved(false);setSaveMessage("");}} placeholder="Rent: …&#10;Deposit: …&#10;Address: …"/></label>
        <button className="primary-button mt-4 w-full disabled:opacity-50" disabled={!text.trim()} onClick={()=>{setDraft(parseWhatsAppListing(text));setDownloaded(false);setSavedId(null);setAddressSaved(false);setSaveMessage("");}}>Extract property details</button>
        {draft&&<div className="mt-6 border-t border-slate-200 pt-5">
          <p className="font-bold text-navy">Review your draft</p><p className="mt-1 text-sm text-slate-600">Check every extracted field. This draft is not verified and cannot be published yet.</p>
          <fieldset disabled={!!savedId||saving} className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="field-label sm:col-span-2">Title<input value={draft.title??""} onChange={e=>edit("title",e.target.value||null)}/></label>
            <label className="field-label">Monthly rent (€)<input type="number" min={0} step="0.01" value={draft.rentEuros??""} onChange={e=>edit("rentEuros",numeric(e.target.value))}/></label>
            <label className="field-label">Deposit (€)<input type="number" min={0} step="0.01" value={draft.depositEuros??""} onChange={e=>edit("depositEuros",numeric(e.target.value))}/></label>
            <label className="field-label sm:col-span-2">Address<input value={draft.address??""} onChange={e=>edit("address",e.target.value||null)}/></label>
            <label className="field-label">Postal code<input value={draft.postalCode??""} onChange={e=>edit("postalCode",e.target.value||null)}/></label>
            <label className="field-label">City<input value={draft.city??""} onChange={e=>edit("city",e.target.value||null)}/></label>
            <label className="field-label">Availability<input value={draft.availability??""} onChange={e=>edit("availability",e.target.value||null)}/></label>
            <label className="field-label">Contact phone<input type="tel" value={draft.phone??""} onChange={e=>edit("phone",e.target.value||null)}/></label>
            <label className="field-label">Housing type<select value={draft.type??""} onChange={e=>edit("type",(e.target.value||null) as ListingDraft["type"])}><option value="">Not specified</option><option value="shared-room">Shared room</option><option value="studio">Studio</option><option value="student-residence">Student residence</option><option value="apartment">Apartment</option></select></label>
            <label className="field-label">Agency fees<select value={draft.agencyFees??""} onChange={e=>{const value=(e.target.value||null) as ListingDraft["agencyFees"];setDraft(old=>old?{...old,agencyFees:value,agencyFeeEuros:value==="none"?0:old.agencyFeeEuros}:old);setDownloaded(false);}}><option value="">Not specified</option><option value="applicable">Applicable</option><option value="none">None</option></select></label>
            {draft.agencyFees==="applicable"&&<label className="field-label">Agency fee amount (€)<input type="number" min={0} step="0.01" value={draft.agencyFeeEuros??""} onChange={e=>edit("agencyFeeEuros",numeric(e.target.value))}/></label>}
            {([["proofOfAddress","Proof of address"],["billsIncluded","Bills included"],["furnished","Furnished"],["kitchen","Kitchen"]] as const).map(([key,label])=><label key={key} className="field-label">{label}<select value={draft[key]===null?"":String(draft[key])} onChange={e=>edit(key,e.target.value===""?null:e.target.value==="true")}><option value="">Not specified</option><option value="true">Yes</option><option value="false">No</option></select></label>)}
          </fieldset>
          <div className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900"><strong>Review notes from import</strong><ul className="mt-2 list-disc space-y-1 pl-5">{draft.warnings.map(w=><li key={w}>{w}</li>)}</ul></div>
          {supabaseConfigured&&<button className="primary-button mt-5 w-full disabled:opacity-50" disabled={saving||!!savedId&&(!draft.address||addressSaved)} onClick={saveDraft}>{saving?"Saving…":savedId?"Finish saving private address":"Save draft to StayConnect"}</button>}
          {saveMessage&&<p role="status" className="mt-3 rounded-xl bg-slate-100 p-3 text-sm text-navy">{saveMessage}</p>}{savedId&&<Link href="/agent" className="mt-3 block rounded-xl border border-slate-300 px-4 py-3 text-center font-bold text-navy">Open agent dashboard</Link>}
          <button className="mt-5 w-full rounded-xl bg-navy px-5 py-3 font-bold text-white" onClick={download}>Download draft (JSON)</button>
          {downloaded&&<p role="status" className="mt-2 text-center text-sm text-[#466b58]">Draft export requested. No listing was published.</p>}
        </div>}
      </div>
    </div>
  </section>;
}
