import test from "node:test";
import assert from "node:assert/strict";
import {buildEmail,eligibleContact,sendEmail} from "../supabase/functions/send-notification-emails/email.mjs";
test("student email links to the approved homes and opt-out settings",()=>{
  const message=buildEmail("new_home","https://stayconnect.example");
  assert.match(message.subject,/New home available/);
  assert.match(message.text,/https:\/\/stayconnect.example\/#homes/);
  assert.match(message.text,/https:\/\/stayconnect.example\/notifications/);
  assert.throws(()=>buildEmail("unknown","https://stayconnect.example"));
  assert.throws(()=>buildEmail("new_home","http://localhost:3000"));
});
test("only opted-in verified email addresses are eligible",()=>{
  const user={email:"student@example.com",email_confirmed_at:"2026-12-29"};
  assert.equal(eligibleContact(user,{enabled:true}),user.email);
  assert.equal(eligibleContact(user,{enabled:false}),null);
  assert.equal(eligibleContact({...user,email_confirmed_at:null},{enabled:true}),null);
});
test("provider acceptance is not represented as delivered; requests have idempotency key",async()=>{
  const result=await sendEmail({key:"fake",from:"test@example.com",to:"student@example.com",jobId:"test-job",message:{subject:"Test",text:"Test"},fetcher:async(url,request)=>{
    assert.equal(url,"https://api.resend.com/emails");
    assert.equal(request.headers["Idempotency-Key"],"stayconnect/test-job");
    assert.deepEqual(JSON.parse(request.body).to,["student@example.com"]);
    return Response.json({id:"test-accepted"});
  }});
  assert.deepEqual(result,{state:"accepted",provider_id:"test-accepted"});
});
