const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
async function equalSecret(candidate,expected){
  if(typeof candidate!=="string"||typeof expected!=="string"||expected.length<20||!candidate)return false;
  const encoder=new TextEncoder();
  const values=await Promise.all([candidate,expected].map(value=>crypto.subtle.digest("SHA-256",encoder.encode(value))));
  const left=new Uint8Array(values[0]),right=new Uint8Array(values[1]);
  let difference=0;
  for(let i=0;i<left.length;i++)difference|=left[i]^right[i];
  return difference===0;
}
async function signedInAdmin(bearer,env,fetcher){
  if(typeof bearer!=="string"||!bearer.startsWith("eyJ"))return false;
  const url=env.get("SUPABASE_URL");
  let key;
  try { key=JSON.parse(env.get("SUPABASE_PUBLISHABLE_KEYS")??"{}").default; } catch { /* use legacy anon key */ }
  key??=env.get("SUPABASE_ANON_KEY");
  if(!url||!key)return false;
  try{
    const headers={apikey:key,Authorization:"Bearer "+bearer};
    const identity=await fetcher(url+"/auth/v1/user",{headers,signal:AbortSignal.timeout(5000)});
    if(!identity.ok)return false;
    const user=await identity.json();
    if(!user?.id||!user.email_confirmed_at)return false;
    const membership=await fetcher(url+"/rest/v1/admin_memberships?select=user_id&user_id=eq."+encodeURIComponent(user.id),{headers,signal:AbortSignal.timeout(5000)});
    if(!membership.ok)return false;
    const rows=await membership.json();
    return Array.isArray(rows)&&rows.some(row=>row.user_id===user.id);
  }catch{return false;}
}
export async function testEmail(request,env,fetcher=fetch,now=new Date()){
  if(request.method!=="POST")return response({error:"Method not allowed"},405);
  // A project service credential or a dedicated 256-bit test-only token can invoke this one-recipient test.
  // Never authorize via an unverified JWT claim or a publishable key.
  let defaultSecret;
  try { defaultSecret=JSON.parse(env.get("SUPABASE_SECRET_KEYS")??"{}").default; } catch { /* legacy service key still works */ }
  const apiKey=request.headers.get("apikey");
  const bearer=request.headers.get("Authorization")?.replace(/^Bearer /i,"");
  const testToken=env.get("STAYCONNECT_EMAIL_TEST_TOKEN");
  const scopedTokenAllowed=typeof testToken==="string"&&/^[a-f0-9]{64}$/.test(testToken)&&await equalSecret(request.headers.get("x-test-token"),testToken);
  const authorized=scopedTokenAllowed || await equalSecret(bearer,env.get("SUPABASE_SERVICE_ROLE_KEY")) ||
    (typeof defaultSecret==="string"&&defaultSecret.startsWith("sb_secret_")&&await equalSecret(apiKey,defaultSecret));
  if(!authorized&&!await signedInAdmin(bearer,env,fetcher))return response({error:"Unauthorized. Sign in as a verified administrator."},401);
  const resendKey=env.get("RESEND_API_KEY");
  const recipient=env.get("STAYCONNECT_TEST_EMAIL")?.trim();
  const configuredSender=env.get("STAYCONNECT_EMAIL_FROM")?.trim();
  const sender=configuredSender||"Stay Connect <onboarding@resend.dev>";
  if(!resendKey||!recipient||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)){
    return response({error:"Configure RESEND_API_KEY and STAYCONNECT_TEST_EMAIL in Supabase Secrets"},503);
  }
  // Request body is deliberately ignored. No arbitrary recipient or subject can be supplied.
  const day=now.toISOString().slice(0,10);
  try{
    const result=await fetcher("https://api.resend.com/emails",{
      method:"POST",
      headers:{Authorization:"Bearer "+resendKey,"Content-Type":"application/json","Idempotency-Key":(configuredSender?"stayconnect-branded-email-test/":"stayconnect-email-pilot/")+day},
      body:JSON.stringify({
        from:sender,
        to:[recipient],
        subject:"Stay Connect — Email test",
        text:"This is a manual test of Stay Connect's email service. No real property listing, student notification or approval was generated. If you received this, the test email reached your inbox."
      }),signal:AbortSignal.timeout(8000)
    });
    if(!result.ok){
      const error=result.status===403?(configuredSender?"Resend rejected the test sender or recipient. Check the verified sender domain and API key permissions.":"Resend rejected the test sender or recipient. Use the same email address you registered with Resend."):result.status===401?"Resend API key rejected. Verify the saved key.":"Resend rejected the test; check your Resend dashboard logs.";
      return response({status:"rejected",provider_status:result.status,error},502);
    }
    const data=await result.json();
    if(typeof data.id!=="string")return response({status:"unknown",error:"Provider response could not be verified"},502);
    return response({status:"accepted",message:"Resend accepted the test email. Check your inbox or spam and Resend logs.",message_id:data.id});
  }catch{return response({status:"unknown",error:"Could not confirm provider acceptance. Check Resend logs before retrying."},502);}
}
