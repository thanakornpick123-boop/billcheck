export function normalizePhone(raw) {
  let digits = String(raw ?? '').replace(/\D/g, '')
  if (digits.startsWith('66') && digits.length === 11) digits = '0' + digits.slice(2)
  if (digits.length === 9) digits = '0' + digits
  return digits
}

export function isValidThaiPhone(phone) {
  return /^0\d{9}$/.test(phone)
}

export function formatPhone(phone) {
  const digits = String(phone ?? '').replace(/\D/g, '')
  if (digits.length !== 10) return digits
  return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`
}
