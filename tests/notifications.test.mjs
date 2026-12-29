import {test} from "node:test";
import assert from "node:assert/strict";
import {notificationTitles,notificationDestination,notificationDescription} from "../src/lib/notifications.ts";
test("student activity opens only student pages",()=>{
  assert.equal(notificationDestination("student","saved_unavailable"),"/student#homes");
  assert.equal(notificationDestination("student","agent_outcome"),"/student#enquiries");
  assert.equal(notificationDestination("student","report_resolved"),"/student#enquiries");
});
test("agent and admin notifications route correctly",()=>{
  assert.equal(notificationDestination("agent","agent_suspended"),"/account");
  assert.equal(notificationDestination("agent","property_needs_changes"),"/agent");
  assert.equal(notificationDestination("agent","enquiry_new"),"/agent#enquiries");
  assert.equal(notificationDestination("admin","agent_application"),"/admin");
  assert.equal(notificationDestination("admin","report_new"),"/admin#enquiries");
});
test("all notification titles are present and matching lease outcomes are qualified",()=>{
  assert.equal(Object.keys(notificationTitles).length,20);
  assert.match(notificationDescription("lease_reported"),/self-reported/);
});

test("new home alerts open public available homes",()=>{
  assert.equal(notificationDestination("student","new_home"),"/#homes");
  assert.match(notificationDescription("new_home"),/approved/);
});
