import assert from "node:assert/strict";
import { test } from "node:test";
import { parseWhatsAppListing } from "../src/lib/whatsapp-listing.ts";

test("extracts a draft from a typical advertisement", () => {
  const draft = parseWhatsAppListing("🥳 SHARING ROOM AVAILABLE FOR 1 GIRL\n💶 Rent: 300€ / month\nDeposit: No\nAddress: 10 rue Exemple, 95000 Cergy, France\nCheck-in: Immediately\nDomicile: Provided\nAll bills and charges included in rent\nFully furnished\nKitchen available\nAgency fees applicable.\n☎️ +33 6 00 00 00 00");
  assert.equal(draft.type, "shared-room");
  assert.equal(draft.rentEuros, 300);
  assert.equal(draft.depositEuros, 0);
  assert.equal(draft.postalCode, "95000");
  assert.equal(draft.city, "Cergy");
  assert.equal(draft.proofOfAddress, true);
  assert.equal(draft.billsIncluded, true);
  assert.equal(draft.phone, "+33600000000");
  assert.equal(draft.agencyFees, "applicable");
  assert.equal(draft.agencyFeeEuros, null);
  assert.equal(draft.requiresOccupancyReview, true);
  assert.equal(draft.status, "draft");
});

test("handles prices with thousands and cents", () => {
  const draft = parseWhatsAppListing("Studio\nRent: 1 250,50 €\nDeposit: 1 250 €\nAgency fees: 200 €");
  assert.equal(draft.rentEuros, 1250.5);
  assert.equal(draft.depositEuros, 1250);
  assert.equal(draft.agencyFeeEuros, 200);
});

test("does not fabricate missing data", () => {
  const draft = parseWhatsAppListing("A new place");
  assert.equal(draft.rentEuros, null);
  assert.equal(draft.phone, null);
  assert.equal(draft.billsIncluded, null);
  assert.equal(draft.status, "draft");
  assert.ok(draft.warnings.length >= 5);
});

test("handles negative statements", () => {
  const draft = parseWhatsAppListing("Apartment\nRent: €800\nDomicile: Not provided\nBills not included\nUnfurnished\nNo kitchen\nNo agency fees");
  assert.equal(draft.proofOfAddress, false);
  assert.equal(draft.billsIncluded, false);
  assert.equal(draft.furnished, false);
  assert.equal(draft.kitchen, false);
  assert.equal(draft.agencyFeeEuros, 0);
});

test("normalizes a French local telephone number", () => {
  assert.equal(parseWhatsAppListing("Contact: 06 00 00 00 00").phone, "+33600000000");
});
