export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

export function normalizeIndianMobile(value: string) {
  const digits = digitsOnly(value);
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 10) return digits;
  return "";
}

export function isValidIndianMobile(value: string) {
  return /^[6-9]\d{9}$/.test(normalizeIndianMobile(value));
}

export function phonesMatch(left: string, right: string) {
  const a = normalizeIndianMobile(left);
  const b = normalizeIndianMobile(right);
  return Boolean(a && b && a === b);
}
