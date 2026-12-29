export type Audience = "student" | "agent" | "admin";
export const notificationTitles = {
  agent_application: "Agent application needs review",
  agent_verified: "Agent account verified",
  agent_rejected: "Agent application rejected",
  agent_suspended: "Agent access suspended",
  agent_pending: "Agent application submitted",
  property_review: "Property submitted for review",
  property_pending: "Your property is awaiting review",
  property_published: "Your property was published",
  property_needs_changes: "Property changes requested",
  property_rented: "Property marked rented",
  property_withdrawn: "Property withdrawn",
  new_home: "New home available",
  saved_unavailable: "A saved home may no longer be available",
  enquiry_new: "New student enquiry",
  student_outcome: "Student updated their rental outcome",
  agent_outcome: "Agent updated their rental outcome",
  lease_reported: "Both parties reported a signed lease",
  report_new: "New listing safety report",
  report_resolved: "Your listing report was resolved",
  report_dismissed: "Your listing report was dismissed"
} as const;
export type NotificationKind = keyof typeof notificationTitles;
export function notificationDestination(audience: Audience,kind: NotificationKind): string {
  if (audience === "admin") return ["enquiry_new","student_outcome","agent_outcome","lease_reported","report_new"].includes(kind) ? "/admin#enquiries" : "/admin";
  if (audience === "agent") return kind.startsWith("agent_") && kind !== "agent_outcome" ? "/account" : ["enquiry_new","student_outcome","agent_outcome","lease_reported"].includes(kind) ? "/agent#enquiries" : "/agent";
  if (kind === "new_home") return "/#homes";
  return kind === "saved_unavailable" ? "/student#homes" : "/student#enquiries";
}
export function notificationDescription(kind: NotificationKind): string {
  if(kind==="new_home")return "A new home has been approved. Browse the latest available properties and contact the agent directly.";
  if(kind==="lease_reported")return "Check the latest reports. Matching confirmations are self-reported, not independently verified.";
  if(kind==="saved_unavailable")return "Open your shortlist to check its current availability.";
  if(kind==="enquiry_new")return "Review the enquiry reference and contact the student through your existing direct conversation, if available.";
  return "Open the relevant dashboard to check the latest status.";
}
