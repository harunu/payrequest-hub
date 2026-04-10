export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

export function isValidPhone(phone: string): boolean {
  // E.164 format: +countrycode followed by digits, 8-15 chars total
  return /^\+[1-9]\d{7,14}$/.test(phone.trim())
}

export function isValidContact(contact: string): boolean {
  return isValidEmail(contact) || isValidPhone(contact)
}

export function contactToFields(contact: string): { email: string | null; phone: string | null } {
  if (isValidEmail(contact)) return { email: contact.toLowerCase().trim(), phone: null }
  if (isValidPhone(contact)) return { email: null, phone: contact.trim() }
  return { email: null, phone: null }
}
