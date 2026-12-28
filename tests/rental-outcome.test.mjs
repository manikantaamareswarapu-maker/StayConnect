import assert from "node:assert/strict";
import { test } from "node:test";
import { rentalOutcome } from "../src/lib/rental-outcome.ts";
test("only both parties agreeing counts as a matching rental report", () => {
  assert.equal(rentalOutcome("signed","signed"),"Both report a signed lease");
  assert.equal(rentalOutcome("signed","pending"),"Awaiting second confirmation");
  assert.equal(rentalOutcome("pending","signed"),"Awaiting second confirmation");
  assert.equal(rentalOutcome("not_signed","signed"),"Conflicting reports");
  assert.equal(rentalOutcome("signed","not_signed"),"Conflicting reports");
  assert.equal(rentalOutcome("not_signed","pending"),"No completed rental reported");
  assert.equal(rentalOutcome("pending","pending"),"Awaiting updates");
});
