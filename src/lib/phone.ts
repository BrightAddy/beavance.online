/** Turns any usual way of writing a Ghana number into 233XXXXXXXXX. Gives null if it is not one. */
export function ghanaPhone(typed: string) {
  const digits = typed.replace(/[\s().-]/g, "").replace(/^(\+|00)/, "");
  const local = digits.replace(/^233/, "").replace(/^0/, "");
  return /^[235]\d{8}$/.test(local) ? `233${local}` : null;
}

/** 233241234567 becomes 024 123 4567. */
export function readablePhone(phone: string) {
  return phone.replace(/^\+?233(\d{2})(\d{3})(\d{4})$/, "0$1 $2 $3");
}
