// This worker is deliberately unavailable until configured by the project owner.
// It authenticates a dedicated internal worker token, not a public user JWT.
import {buildEmail,eligibleContact,sendEmail} from "./email.mjs";
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
async function equalSecret(a:string,b:string){
  const encoder=new TextEncoder();
  const [x,y]=await Promise.all([a,b].map(value=>crypto.subtle.digest("SHA-256",encoder.encode(value))));
  const left=new Uint8Array(x),right=new Uint8Array(y);
  let difference=0;
  for(let i=0;i<left.length;i++)difference|=left[i]^right[i];
  return difference===0;
}
Deno.serve(async(req:Request)=>{
  if(req.method!=="POST")return json({error:"Method not allowed"},405);
  const workerToken=Deno.env.get("STAYCONNECT_EMAIL_WORKER_TOKEN");
  if(!workerToken||workerToken.length<32||!await equalSecret(req.headers.get("x-worker-token")??"",workerToken))return json({error:"Unauthorized"},401);
  const apiKey=Deno.env.get("RESEND_API_KEY");
  const from=Deno.env.get("STAYCONNECT_EMAIL_FROM");
  const origin=Deno.env.get("STAYCONNECT_APP_ORIGIN");
  const projectUrl=Deno.env.get("SUPABASE_URL");
  const secretKeys=Deno.env.get("SUPABASE_SECRET_KEYS");
  let serviceKey:string|undefined;
  try{serviceKey=secretKeys?JSON.parse(secretKeys).default:undefined;}catch{return json({error:"Configuration unavailable"},503);}
  serviceKey??=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if(Deno.env.get("STAYCONNECT_EMAIL_ENABLED")!=="true"||!apiKey||!from||!origin||!projectUrl||!serviceKey)return json({error:"Email service inactive"},503);
  try{buildEmail("new_home",origin);}catch{return json({error:"Invalid configured site origin"},503);}
  const headers:Record<string,string>={"apikey":serviceKey,"Content-Type":"application/json"};
  if(!serviceKey.startsWith("sb_secret_"))headers.Authorization="Bearer "+serviceKey;
  async function db(path:string,method="GET",body?:unknown){
    const res=await fetch(projectUrl+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(8000)});
    if(!res.ok)throw new Error("Database operation failed");
    const text=await res.text();
    return text?JSON.parse(text):null;
  }
  type Job={job_id:string;recipient_id:string;kind:string;audience:string};
  let jobs:Job[];
  try{
    await db("/rest/v1/rpc/stayconnect_expire_email_jobs","POST",{});
    jobs=await db("/rest/v1/rpc/stayconnect_claim_email_jobs","POST",{p_limit:5});
  }catch{return json({error:"Unable to claim jobs"},503);}
  const counts={accepted:0,skipped:0,failed:0,unknown:0};
  for(const job of jobs){
    let result:{state:keyof typeof counts;provider_id:string|null}={state:"unknown",provider_id:null};
    try{
      const [userResult,preferences]=await Promise.all([
        db("/auth/v1/admin/users/"+encodeURIComponent(job.recipient_id)),
        db("/rest/v1/notification_email_preferences?select=enabled&user_id=eq."+encodeURIComponent(job.recipient_id))
      ]);
      const email=eligibleContact(userResult?.user??userResult,preferences?.[0]);
      // Verify preference and confirmed current email at send time. Never use a contact field from a listing.
      if(!email)result={state:"skipped",provider_id:null};
      else{
        const message=buildEmail(job.kind,origin);
        const sent=await sendEmail({key:apiKey,from,to:email,jobId:job.job_id,message});
        result={state:sent.state as keyof typeof counts,provider_id:sent.provider_id};
      }
    }catch{result={state:"unknown",provider_id:null};}
    try{
      await db("/rest/v1/notification_email_outbox?id=eq."+encodeURIComponent(job.job_id)+"&state=eq.processing","PATCH",result);
      counts[result.state]++;
    }catch{counts.unknown++;}
  }
  return json({processed:jobs.length,...counts});
});
