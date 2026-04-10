export function validateEmail(value: string): string | null {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(value)) return "Please enter a valid email address"
  return null
}

export function validatePhone(value: string): string | null {
  const phoneRegex = /^\+\d{7,15}$/
  const cleaned = value.replace(/[\s\-()]/g, "")
  if (!phoneRegex.test(cleaned)) return "Please enter a valid phone number (E.164 format, e.g. +14155550101)"
  return null
}

export function validateRecipientContact(value: string): string | null {
  if (!value.trim()) return "Please enter a valid email or phone number"
  if (value.includes("@")) return validateEmail(value)
  return validatePhone(value)
}

export function validateAmount(value: string): string | null {
  if (!value.trim()) return "Amount is required"
  const match = value.match(/^(\d+)(?:\.(\d+))?$/)
  if (!match) return "Please enter a valid amount"
  const decimals = match[2] ?? ""
  if (decimals.length > 2) return "Use at most 2 decimal places"
  const dollars = parseInt(match[1], 10)
  const cents = decimals ? parseInt(decimals.padEnd(2, "0"), 10) : 0
  const total = dollars * 100 + cents
  if (total <= 0) return "Amount must be greater than $0.00"
  if (total > 1000000) return "Amount cannot exceed $10,000.00"
  return null
}

export function validateNote(value: string): string | null {
  if (value.length > 200) return "Note cannot exceed 200 characters"
  return null
}
