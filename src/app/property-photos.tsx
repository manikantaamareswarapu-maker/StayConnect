"use client";

import { useEffect, useRef, useState } from "react";
import { getSupabase } from "../lib/supabase-browser";

export const PHOTO_BUCKET = "property-photos";
export type PhotoRow = {id:string;property_id:string;storage_path:string;display_order:number};
type Photo = PhotoRow & {url:string};

export async function signedPhotoURLs(paths:string[]) {
  const client=getSupabase();
  if(!client||!paths.length)return new Map<string,string>();
  const {data,error}=await client.storage.from(PHOTO_BUCKET).createSignedUrls(paths,300);
  if(error)throw error;
  return new Map((data??[]).filter(p=>p.signedUrl&&!p.error).map(p=>[p.path!,p.signedUrl!]));
}

async function preparePhoto(file:File):Promise<Blob>{
  if(!["image/jpeg","image/png","image/webp"].includes(file.type))throw new Error("Choose a JPEG, PNG or WebP image.");
  if(file.size>10*1024*1024)throw new Error("Original photo must be 10 MB or smaller.");
  const image=await createImageBitmap(file);
  try{
    if(image.width*image.height>40_000_000)throw new Error("Image is too large. Resize it and try again.");
    const scale=Math.min(1,2000/Math.max(image.width,image.height));
    const canvas=document.createElement("canvas");
    canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
    const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Unable to process image.");
    ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Unable to convert photo.")),"image/jpeg",.86));
    if(blob.size>5*1024*1024)throw new Error("Photo is too large after compression.");
    return blob;
  }finally{image.close();}
}

export default function PropertyPhotos({propertyId,ownerId,editable=false,onChanged,onBusyChange}:{propertyId:string;ownerId?:string;editable?:boolean;onChanged?:()=>void;onBusyChange?:(busy:boolean)=>void}){
  const [photos,setPhotos]=useState<Photo[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [version,setVersion]=useState(0);
  const [consent,setConsent]=useState(false);
  const fileInput=useRef<HTMLInputElement|null>(null);
  const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  useEffect(()=>{
    const client=getSupabase();if(!client)return;
    let active=true;
    async function load(){
      const {data,error}=await client!.from("property_photos").select("id,property_id,storage_path,display_order").eq("property_id",propertyId).order("display_order").limit(30);
      if(error)throw error;
      const rows=(data??[]) as PhotoRow[];
      const urls=await signedPhotoURLs(rows.map(p=>p.storage_path));
      if(active){setPhotos(rows.map(p=>({...p,url:urls.get(p.storage_path)??""})));setLoading(false);}
    }
    void load().catch(e=>{if(active){setError((e as {message?:string})?.message??"Could not load photos.");setLoading(false);}});
    return()=>{active=false;};
  },[propertyId,version]);

  async function upload(files:FileList|null){
    const client=getSupabase();if(!client||!editable||!ownerId||!files||!consent||busy||loading)return;
    const selected=Array.from(files);
    if(!selected.length)return;
    if(photos.length+selected.length>8){setError("A maximum of 8 photos per listing is allowed in the pilot.");if(fileInput.current)fileInput.current.value="";return;}
    setBusy(true);onBusyChange?.(true);setError("");setMessage("");
    let uploaded=0;
    try{
      for (const [i,file] of selected.entries()){
        const blob=await preparePhoto(file);
        const path=ownerId+"/"+propertyId+"/"+crypto.randomUUID()+".jpg";
        const result=await client.storage.from(PHOTO_BUCKET).upload(path,blob,{contentType:"image/jpeg",upsert:false,cacheControl:"60"});
        if(result.error)throw result.error;
        const nextOrder=Math.max(-1,...photos.map(p=>p.display_order))+1+i;
        const record=await client.from("property_photos").insert({property_id:propertyId,storage_path:path,display_order:nextOrder});
        if(record.error){
          const cleanup=await client.storage.from(PHOTO_BUCKET).remove([path]);
          if(cleanup.error)throw new Error("Photo metadata could not be saved; a private file may need administrator cleanup.");
          throw record.error;
        }
        uploaded++;
      }
      if(mounted.current)setMessage(uploaded+" photo(s) uploaded.");
    }catch(e){if(mounted.current)setError((uploaded?uploaded+" photo(s) saved. ":"")+((e as {message?:string})?.message??"Upload failed."));}
    finally{onBusyChange?.(false);if(mounted.current){setBusy(false);setVersion(v=>v+1);if(fileInput.current)fileInput.current.value="";onChanged?.();}}
  }
  async function remove(photo:Photo){
    const client=getSupabase();if(!client||!editable||busy||!window.confirm("Remove this photo from the listing?"))return;
    setBusy(true);onBusyChange?.(true);setError("");setMessage("");
    try{
      const meta=await client.from("property_photos").delete().eq("id",photo.id).eq("property_id",propertyId).select("id").single();
      if(meta.error)throw meta.error;
      const result=await client.storage.from(PHOTO_BUCKET).remove([photo.storage_path]);
      if(result.error)throw new Error("Photo removed from the listing. Its private file may need administrator cleanup.");
      setMessage("Photo removed.");
    }catch(e){setError((e as {message?:string})?.message??"Could not remove photo.");}
    finally{onBusyChange?.(false);setBusy(false);setVersion(v=>v+1);onChanged?.();}
  }
  return <section className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold text-navy">Accommodation photos</h3><button type="button" disabled={busy} onClick={()=>{setLoading(true);setError("");setVersion(v=>v+1);}} className="text-sm font-semibold text-navy underline">Refresh photos</button></div>
    {loading?<p role="status" className="text-sm text-slate-600">Loading photos…</p>:photos.length===0?<p className="rounded-lg bg-white p-3 text-sm text-slate-600">No actual property photos uploaded yet.</p>:<div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{photos.map((p,i)=><div key={p.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">{p.url?
      // Signed URLs are private and short-lived; do not send them through the image optimizer.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={p.url} alt={"Accommodation photo "+(i+1)} className="aspect-[4/3] w-full object-cover" loading="lazy" referrerPolicy="no-referrer"/>:<div className="aspect-[4/3] grid place-items-center text-xs text-slate-500">Unavailable</div>}{editable&&<button type="button" disabled={busy} onClick={()=>remove(p)} className="w-full border-t border-slate-200 p-2 text-sm font-semibold text-navy">Remove photo</button>}</div>)}</div>}
    {editable&&<div className="rounded-xl border border-dashed border-sage bg-white p-4">
      <label className="flex items-start gap-2 text-sm text-slate-600"><input className="mt-1 accent-navy" type="checkbox" checked={consent} disabled={busy} onChange={e=>setConsent(e.target.checked)}/>I have permission to publish these actual property photos. No people, personal documents or private information are visible.</label>
      <label className="mt-3 block text-sm font-semibold text-navy">Select accommodation photos<input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={!consent||busy||loading||photos.length>=8} className="mt-2 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-navy file:px-3 file:py-2 file:text-white disabled:opacity-50" onChange={e=>void upload(e.target.files)}/></label>
      <p className="mt-2 text-xs text-slate-500">JPEG, PNG or WebP · up to 8 photos · maximum 10 MB per original. Photos are resized to JPEG without original metadata.</p>
    </div>}
    {busy&&<p role="status" className="text-sm text-slate-600">Working with photos…</p>}{message&&<p role="status" className="text-sm text-emerald-800">{message}</p>}{error&&<p role="alert" className="text-sm text-red-800">{error}</p>}
  </section>;
}
