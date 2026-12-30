export type SearchableHome = {
  city: string;
  postal_code: string;
  housing_type: string;
  monthly_rent: number;
  security_deposit: number | null;
  bills_included: boolean | null;
  availability_date?: string | null;
  agency_fee?: number | null;
};

export function filterHomes<T extends SearchableHome>(homes: T[], filters: {
  city: string; type: string; max: string; noDeposit: boolean; bills: boolean; sort: string; moveIn?: string; noFee?: boolean;
}): T[] {
  const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  const search = normalize(filters.city);
  const filtered = homes.filter(h =>
    (!search || normalize(h.city + " " + h.postal_code).includes(search)) &&
    (!filters.type || h.housing_type === filters.type) &&
    (!filters.max || h.monthly_rent <= Number(filters.max)) &&
    (!filters.noDeposit || h.security_deposit === 0) &&
    (!filters.bills || h.bills_included === true) &&
    (!filters.moveIn || (Boolean(h.availability_date) && h.availability_date! <= filters.moveIn)) &&
    (!filters.noFee || h.agency_fee === 0)
  );
  if (filters.sort === "low") filtered.sort((a, b) => a.monthly_rent - b.monthly_rent);
  if (filters.sort === "high") filtered.sort((a, b) => b.monthly_rent - a.monthly_rent);
  return filtered;
}

export function contactNumber(raw: string): string | null {
  if (!/^[+\d\s.()-]+$/.test(raw)) return null;
  const compact = raw.replace(/[\s.()-]/g, "");
  const international = /^0[1-9]\d{8}$/.test(compact)
    ? "+33" + compact.slice(1)
    : compact.startsWith("00") ? "+" + compact.slice(2) : compact;
  return /^\+[1-9]\d{7,14}$/.test(international) ? international : null;
}
