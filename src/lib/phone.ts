/** "050-123-4567" → "972501234567" (the format Supabase Auth stores). */
export function normalizeIlPhone(input: string) {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "972" + d.slice(1);
  return d;
}
export const isValidIlMobile = (p: string) => /^9725\d{8}$/.test(normalizeIlPhone(p));
export const displayPhone = (p: string) => (p.startsWith("972") ? "0" + p.slice(3) : p).replace(/^(\d{3})(\d{3})(\d+)$/, "$1-$2-$3");
