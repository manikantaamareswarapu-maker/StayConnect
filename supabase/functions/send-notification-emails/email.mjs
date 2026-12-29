// All external content is fixed; no agent-supplied message, address or phone is emailed.
const titles = {
  agent_application:"Agent application needs review",
  agent_verified:"Agent account verified",
  agent_rejected:"Agent application rejected",
  agent_suspended:"Agent access suspended",
  agent_pending:"Agent application submitted",
  property_review:"Property submitted for review",
  property_pending:"Your property is awaiting review",
  property_published:"Your property was published",
  property_needs_changes:"Property changes requested",
  property_rented:"Property marked rented",
  property_withdrawn:"Property withdrawn",
  new_home:"New home available",
  saved_unavailable:"A saved home may no longer be available",
  enquiry_new:"New student enquiry",
  student_outcome:"Student updated their rental outcome",
  agent_outcome:"Agent updated their rental outcome",
  lease_reported:"Both parties reported a signed lease",
  report_new:"New listing safety report",
  report_resolved:"Your listing report was resolved",
  report_dismissed:"Your listing report was dismissed"
};
export function buildEmail(kind,origin){
  const url=new URL(origin);
  if(url.protocol!=="https:"||url.username||url.password||url.search||url.hash||url.pathname!=="/")throw new Error("Invalid app origin");
  const title=Object.hasOwn(titles,kind)?titles[kind]:null;
  if(!title)throw new Error("Unknown notification");
  const destination=kind==="new_home"?"/#homes":"/notifications";
  const wording=kind==="new_home"?"An approved home was published on Stay Connect. Availability may change.":"You have an update in your Stay Connect account.";
  return {
    subject:"Stay Connect — "+title,
    text:title+"\n\n"+wording+"\n\nOpen Stay Connect: "+new URL(destination,url).href+
    "\n\nTo turn off email alerts, sign in and open your notification settings: "+new URL("/notifications",url).href
  };
}
export function eligibleContact(user,preference){
  return preference?.enabled===true && !!user?.email_confirmed_at &&
    typeof user.email==="string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user.email) ? user.email:null;
}
export async function sendEmail({fetcher=fetch,key,from,to,jobId,message}){
  const response=await fetcher("https://api.resend.com/emails",{
    method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json","Idempotency-Key":"stayconnect/"+jobId},
    body:JSON.stringify({from,to:[to],...message}),signal:AbortSignal.timeout(8000)
  });
  if(!response.ok)return {state:response.status>=500?"unknown":"failed",provider_id:null};
  const data=await response.json();
  if(typeof data.id!=="string")return {state:"unknown",provider_id:null};
  return {state:"accepted",provider_id:data.id};
}
