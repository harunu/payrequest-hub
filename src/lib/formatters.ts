export function formatAmount(amount: string): string {
  const [dollars, cents] = amount.split(".")
  const formatted = new Intl.NumberFormat("en-US").format(parseInt(dollars, 10))
  return `$${formatted}.${(cents ?? "00").padEnd(2, "0")}`
}

export function formatDate(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }) + " at " + d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
}

export function formatRelative(iso: string): string {
  const now = Date.now()
  const then = new Date(iso).getTime()
  const diffMs = now - then
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays === 1) return "1 day ago"
  return `${diffDays} days ago`
}

export function formatCountdown(expiresAt: string): string {
  const now = Date.now()
  const exp = new Date(expiresAt).getTime()
  const diffMs = exp - now

  if (diffMs <= 0) return "Expired"

  const days = Math.floor(diffMs / 86400000)
  const hours = Math.floor((diffMs % 86400000) / 3600000)

  if (days > 0) return `${days} day${days !== 1 ? "s" : ""}, ${hours} hour${hours !== 1 ? "s" : ""}`
  if (hours > 0) return `${hours} hour${hours !== 1 ? "s" : ""}`
  const mins = Math.floor((diffMs % 3600000) / 60000)
  return `${mins} minute${mins !== 1 ? "s" : ""}`
}

export function getInitials(nameOrEmail: string): string {
  if (nameOrEmail.includes("@")) {
    return nameOrEmail.substring(0, 2).toUpperCase()
  }
  const parts = nameOrEmail.trim().split(/\s+/)
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  }
  return nameOrEmail.substring(0, 2).toUpperCase()
}
