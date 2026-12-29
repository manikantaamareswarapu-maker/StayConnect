import {testEmail} from "./pilot.mjs";
Deno.serve(async(request:Request)=>{
  const origin=request.headers.get("Origin");
  const allowed=origin && (origin==="http://localhost:3000"||origin==="http://127.0.0.1:3000"||origin===Deno.env.get("STAYCONNECT_APP_ORIGIN"));
  const cors=allowed?{"Access-Control-Allow-Origin":origin!,"Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info, x-test-token","Vary":"Origin"}:{};
  if(request.method==="OPTIONS")return new Response(null,{status:allowed?204:403,headers:cors});
  if(origin&&!allowed)return new Response(JSON.stringify({error:"Origin not permitted"}),{status:403,headers:{"Content-Type":"application/json"}});
  const result=await testEmail(request,Deno.env);
  return new Response(result.body,{status:result.status,headers:{...Object.fromEntries(result.headers),...cors}});
});
