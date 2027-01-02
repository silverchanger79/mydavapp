/** '' when blank, digits with country code when valid, null when invalid. */
export function normalizePhone(input: string): string | null {
  let raw = input.replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (/^0[6-9]\d{9}$/.test(raw)) raw = raw.slice(1);
  if (!raw) return '';
  if (/^[6-9]\d{9}$/.test(raw)) return `91${raw}`;
  if (/^\+?91[6-9]\d{9}$/.test(raw)) return raw.replace('+', '');
  if (/^\+[1-9]\d{7,14}$/.test(raw) && !raw.startsWith('+91')) return raw.slice(1);
  return null;
}
