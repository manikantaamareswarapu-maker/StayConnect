import assert from "node:assert/strict";
import { test } from "node:test";
import { contactNumber, filterHomes } from "../src/lib/student-homes.ts";

test("French local and international contact numbers", () => {
  assert.equal(contactNumber("06 12 34 56 78"), "+33612345678");
  assert.equal(contactNumber("+33 6 12 34 56 78"), "+33612345678");
  assert.equal(contactNumber("0033 6 12 34 56 78"), "+33612345678");
});
test("rejects malformed or non-international contact numbers", () => {
  for (const input of ["1234", "+", "javascript:alert(1)", "+33abc", "+1234567890123456", "06 12 34 56"]) assert.equal(contactNumber(input), null);
});
const homes = [
  {city:"Garges-lès-Gonesse",postal_code:"95140", housing_type:"shared-room", monthly_rent:300,security_deposit:0,bills_included:true},
  {city:"Nanterre",postal_code:"92000",housing_type:"studio",monthly_rent:550,security_deposit:null,bills_included:null},
  {city:"Nanterre",postal_code:"92000",housing_type:"studio",monthly_rent:400,security_deposit:0,bills_included:false},
];
const filters = {city:"",type:"",max:"",noDeposit:false,bills:false,sort:"recent"};
test("combines location, budget, type and no deposit", () => {
  assert.deepEqual(filterHomes(homes,{...filters,city:"92000",type:"studio",max:"500",noDeposit:true}),[homes[2]]);
});
test("handles accents and excludes unknown bills and deposits", () => {
  assert.deepEqual(filterHomes(homes,{...filters,city:"garges-les",bills:true,noDeposit:true}),[homes[0]]);
  assert.deepEqual(filterHomes(homes,{...filters,bills:true}),[homes[0]]);
});
test("sorts without mutating input", () => {
  assert.deepEqual(filterHomes(homes,{...filters,sort:"low"}).map(h=>h.monthly_rent),[300,400,550]);
  assert.deepEqual(homes.map(h=>h.monthly_rent),[300,550,400]);
});
test("availability and fee filters exclude unspecified values", () => {
  const withDates = homes.map((h,i)=>({...h,availability_date:i===0?"2027-01-01":i===1?null:"2027-02-01",agency_fee:i===0?0:null}));
  assert.deepEqual(filterHomes(withDates,{...filters,moveIn:"2027-01-10",noFee:true}),[withDates[0]]);
});
