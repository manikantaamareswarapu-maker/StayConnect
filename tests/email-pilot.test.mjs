import test from "node:test";
import assert from "node:assert/strict";
import {testEmail} from "../supabase/functions/test-notification-email/pilot.mjs";
const env=new Map([["SUPABASE_SERVICE_ROLE_KEY","a-test-service-key-not-real"],["RESEND_API_KEY","fake"],["STAYCONNECT_TEST_EMAIL","owner@example.com"]]);
const authorized=()=>new Request("https://test.example",{method:"POST",headers:{Authorization:"Bearer a-test-service-key-not-real"},body:JSON.stringify({to:"unwanted@example.com"})});
test("rejects unauthenticated requests without contacting provider",async()=>{
  const result=await testEmail(new Request("https://test.example",{method:"POST"}),env,()=>{throw new Error("must not call")});
  assert.equal(result.status,401);
});
test("requires configured recipient before sending",async()=>{
  const bad=new Map(env);bad.delete("STAYCONNECT_TEST_EMAIL");
  const result=await testEmail(authorized(),bad,()=>{throw new Error("must not call")});
  assert.equal(result.status,503);
});
test("fixed sender, recipient and daily idempotency; accepts only provider ID",async()=>{
  const result=await testEmail(authorized(),env,async(url,params)=>{
    assert.equal(url,"https://api.resend.com/emails");
    assert.equal(params.headers["Idempotency-Key"],"stayconnect-email-pilot/2026-12-29");
    const body=JSON.parse(params.body);
    assert.deepEqual(body.to,["owner@example.com"]);
    assert.equal(body.from,"Stay Connect <onboarding@resend.dev>");
    return Response.json({id:"test"});
  },new Date("2026-12-29T00:00:00Z"));
  assert.equal((await result.json()).status,"accepted");
});
test("rejects provider 403 without returning provider-supplied personal data",async()=>{
  const result=await testEmail(authorized(),env,async()=>Response.json({message:"private address"},{status:403}));
  assert.equal(result.status,502);
  assert.equal((await result.json()).provider_status,403);
});
test("new project secret authentication",async()=>{
  const secrets=new Map(env);secrets.set("SUPABASE_SECRET_KEYS",JSON.stringify({default:"sb_secret_example_not_real_12345"}));
  const result=await testEmail(new Request("https://test.example",{method:"POST",headers:{apikey:"sb_secret_example_not_real_12345"}}),secrets,async()=>Response.json({id:"test"}));
  assert.equal(result.status,200);
});
test("dedicated test token works but wrong or malformed tokens do not",async()=>{
  const dedicated=new Map(env);const token="a".repeat(64);dedicated.set("STAYCONNECT_EMAIL_TEST_TOKEN",token);
  const request=value=>new Request("https://test.example",{method:"POST",headers:{"x-test-token":value}});
  const allowed=await testEmail(request(token),dedicated,async()=>Response.json({id:"test"}));
  assert.equal(allowed.status,200);
  const denied=await testEmail(request("b".repeat(64)),dedicated,()=>{throw new Error("must not call")});
  assert.equal(denied.status,401);
  dedicated.set("STAYCONNECT_EMAIL_TEST_TOKEN","weak");
  const weak=await testEmail(request("weak"),dedicated,()=>{throw new Error("must not call")});
  assert.equal(weak.status,401);
});

test("validated administrator session can send, unprivileged user cannot",async()=>{
  const config=new Map(env);config.set("SUPABASE_URL","https://project.example");config.set("SUPABASE_ANON_KEY","public");
  const req=()=>new Request("https://test.example",{method:"POST",headers:{Authorization:"Bearer eyJ.example.user"}});
  const mock=admin=>async(url)=>{
    if(url.endsWith("/auth/v1/user"))return Response.json({id:"verified-admin",email_confirmed_at:"2026-12-29"});
    if(url.includes("/rest/v1/admin_memberships"))return Response.json(admin?[{user_id:"verified-admin"}]:[]);
    if(url==="https://api.resend.com/emails"&&admin)return Response.json({id:"test"});
    throw new Error("unexpected send");
  };
  assert.equal((await testEmail(req(),config,mock(true))).status,200);
  assert.equal((await testEmail(req(),config,mock(false))).status,401);
});
test("invalid user JWT cannot send",async()=>{
  const config=new Map(env);config.set("SUPABASE_URL","https://project.example");config.set("SUPABASE_ANON_KEY","public");
  const req=new Request("https://test.example",{method:"POST",headers:{Authorization:"Bearer eyJ.invalid"}});
  let calls=0;
  const result=await testEmail(req,config,async()=>{calls++;return new Response(null,{status:401});});
  assert.equal(result.status,401);assert.equal(calls,1);
});
