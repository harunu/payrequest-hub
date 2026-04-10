import { Decimal } from "decimal.js"

// ROUND_HALF_UP = 4 in decimal.js
const ROUND_HALF_UP = 4

export function parseAmount(raw: string): Decimal {
  return new Decimal(raw)
}

export function formatAmount(d: Decimal): string {
  return d.toFixed(2, ROUND_HALF_UP)
}

export function validateAmount(raw: string): string | null {
  let d: Decimal
  try {
    d = new Decimal(raw)
  } catch {
    return "Amount must be a valid number"
  }
  if (d.lte(0)) return "Amount must be greater than 0"
  if (d.gt(10000)) return "Amount cannot exceed $10,000.00"
  if (d.decimalPlaces() > 2) return "Amount can have at most 2 decimal places"
  return null
}
