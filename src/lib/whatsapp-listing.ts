export type ListingDraft = {
  title: string | null;
  type: "shared-room" | "studio" | "student-residence" | "apartment" | null;
  rentEuros: number | null;
  depositEuros: number | null;
  address: string | null;
  postalCode: string | null;
  city: string | null;
  availability: string | null;
  proofOfAddress: boolean | null;
  billsIncluded: boolean | null;
  furnished: boolean | null;
  kitchen: boolean | null;
  agencyFees: "applicable" | "none" | null;
  agencyFeeEuros: number | null;
  phone: string | null;
  requiresOccupancyReview: boolean;
  status: "draft";
  warnings: string[];
};

// Parse a pasted advertisement locally; never publish or verify it automatically.
export function parseWhatsAppListing(ad: string): ListingDraft {
  const clean = ad.normalize("NFKC").replace(/\uFE0F/g, "").replace(/\u20E3/g, "");
  const lines = clean.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const field = (label: RegExp): string | null => {
    for (const line of lines) {
      const match = line.match(label);
      if (match?.[1]?.trim()) return match[1].trim();
    }
    return null;
  };
  const money = (value: string | null): number | null => {
    if (!value) return null;
    const match = value.match(/(?:€\s*)?(\d{1,3}(?:[ .\u00a0]\d{3})+|\d+)(?:[,.](\d{2}))?(?:\s*(?:€|EUR|euros?))?/i);
    if (!match) return null;
    const amount = Number(match[1].replace(/[ .\u00a0]/g, "") + (match[2] ? "." + match[2] : ""));
    return Number.isFinite(amount) && amount >= 0 ? amount : null;
  };
  const yesNo = (value: string | null): boolean | null => {
    if (!value) return null;
    if (/\b(no|non|not provided|not included|non fourni|sans)\b/i.test(value)) return false;
    if (/\b(yes|oui|provided|included|fourni|inclu)\w*\b/i.test(value)) return true;
    return null;
  };
  const title = lines.find((line) => /\b(shar(?:ed|ing)\s+room|studio|apartment|appartement|colocation|chambre|student residence)\b/i.test(line)) ?? null;
  const type = !title ? null
    : /\b(shar(?:ed|ing)\s+room|colocation|chambre)\b/i.test(title) ? "shared-room"
    : /\b(studio)\b/i.test(title) ? "studio"
    : /\b(student residence)\b/i.test(title) ? "student-residence"
    : /\b(apartment|appartement)\b/i.test(title) ? "apartment" : null;
  const rent = field(/\b(?:monthly rent|rent|loyer)\s*[:：-]\s*(.+)/i);
  const deposit = field(/\b(?:security deposit|deposit|dépôt de garantie|caution)\s*[:：-]\s*(.+)/i);
  const address = field(/\b(?:address|adresse)\s*[:：-]\s*(.+)/i);
  const place = address?.match(/\b(\d{5})\s+([^,\n]+)/);
  const availability = field(/\b(?:check[- ]?in|available from|availability|disponibilit[eé])\s*[:：-]\s*(.+)/i);
  const proofOfAddress = yesNo(field(/\b(?:domicile|proof of address|justificatif de domicile)\s*[:：-]\s*(.+)/i));
  const feeLine = lines.find((line) => /\b(?:agency fees?|agent fees?|frais d'agence|honoraires)\b/i.test(line)) ?? null;
  const agencyFees = !feeLine ? null
    : /\b(no|none|sans|aucun)\b/i.test(feeLine) ? "none"
    : /\b(applicable|apply|payable|applicables)\b/i.test(feeLine) || /€|EUR/i.test(feeLine) ? "applicable" : null;
  const phoneMatch = clean.match(/(?:\+33\s*(?:\(0\)\s*)?|0)[1-9](?:[ .-]?\d{2}){4}\b/);
  const digits = phoneMatch?.[0].replace(/\D/g, "") ?? "";
  const phone = digits.startsWith("330") ? "+33" + digits.slice(3)
    : digits.startsWith("33") ? "+" + digits
    : digits.length === 10 && digits.startsWith("0") ? "+33" + digits.slice(1) : null;
  const requiresOccupancyReview = /\b(?:girls?|boys?|female|male|women|woman|men|man|filles?|garçons?|femmes?|hommes?)\b/i.test(clean);
  const depositEuros = deposit && /\b(no|none|non|aucun|sans)\b/i.test(deposit) ? 0 : money(deposit);
  const rentEuros = money(rent);
  const warnings: string[] = [];
  if (rentEuros === null) warnings.push("Confirm monthly rent.");
  if (!address) warnings.push("Confirm the property address.");
  if (depositEuros === null) warnings.push("Confirm security deposit.");
  if (!phone) warnings.push("Confirm the advertiser contact number.");
  const agencyFeeEuros = agencyFees === "none" ? 0 : money(feeLine);
  if (agencyFees === null || (agencyFees === "applicable" && agencyFeeEuros === null)) warnings.push("Confirm whether agency fees apply and their amount.");
  if (requiresOccupancyReview) warnings.push("Review occupancy wording before approval.");
  warnings.push("Verify agent authorization and property details before publication.");
  return {
    title, type, rentEuros, depositEuros, address,
    postalCode: place?.[1] ?? null, city: place?.[2]?.trim() ?? null,
    availability, proofOfAddress,
    billsIncluded: /\b(?:bills|charges)\s+(?:and\s+charges\s+)?(?:are\s+)?(?:not\s+included|excluded)\b/i.test(clean) ? false
      : /\b(?:bills|charges)\s+(?:and\s+charges\s+)?(?:are\s+)?included\b|charges comprises/i.test(clean) ? true : null,
    furnished: /\bunfurnished\b|non meublé/i.test(clean) ? false
      : /\bfurnished\b|\bmeublé/i.test(clean) ? true : null,
    kitchen: /\b(?:no kitchen|sans cuisine)\b/i.test(clean) ? false : /\bkitchen\b|\bcuisine\b/i.test(clean) ? true : null,
    agencyFees, agencyFeeEuros, phone, requiresOccupancyReview, status: "draft", warnings
  };
}
