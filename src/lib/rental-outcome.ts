export type Outcome = "pending" | "signed" | "not_signed";
export function rentalOutcome(student: Outcome, agent: Outcome): string {
  if (student === "signed" && agent === "signed") return "Both report a signed lease";
  if (student === "signed" || agent === "signed") return agent === "not_signed" || student === "not_signed" ? "Conflicting reports" : "Awaiting second confirmation";
  if (student === "not_signed" || agent === "not_signed") return "No completed rental reported";
  return "Awaiting updates";
}
export const outcomeLabels: Record<Outcome,string> = {
  pending: "Not yet reported",
  signed: "Lease signed",
  not_signed: "No lease signed"
};
export const reportReasons = {
  incorrect_details: "Incorrect listing details",
  suspicious_payment: "Suspicious payment request",
  discrimination: "Discriminatory conditions",
  unavailable: "Property no longer available",
  other: "Other safety issue"
} as const;
