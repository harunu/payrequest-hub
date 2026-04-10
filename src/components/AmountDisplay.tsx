import { formatAmount } from "@/lib/formatters"

const sizeClasses = {
  sm: "text-base font-bold",
  lg: "text-2xl font-bold",
  xl: "text-5xl font-bold",
}

export function AmountDisplay({ amount, size = "sm" }: { amount: string; size?: "sm" | "lg" | "xl" }) {
  return <span className={`${sizeClasses[size]} text-foreground`}>{formatAmount(amount)}</span>
}
