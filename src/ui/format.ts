const DATE_FMT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

/** yyyy-mm-dd → "12 décembre 2026" (parsed as a local date, not UTC). */
export function formatDay(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return DATE_FMT.format(new Date(y, m - 1, d));
}

export function boothAddressLine(b: { address?: string; postcode?: string; city?: string }): string {
  const cityPart = [b.postcode, b.city].filter(Boolean).join(' ');
  if (b.address && cityPart && b.address.includes(b.city ?? '\u0000')) return b.address;
  return [b.address, cityPart].filter(Boolean).join(', ');
}
