import type { RequestStatus } from "@/types"

const statusConfig: Record<RequestStatus, { bg: string; text: string; label: string }> = {
  PENDING: { bg: "bg-amber-100", text: "text-amber-800", label: "Pending" },
  PAID: { bg: "bg-green-100", text: "text-green-800", label: "Paid" },
  DECLINED: { bg: "bg-red-100", text: "text-red-800", label: "Declined" },
  EXPIRED: { bg: "bg-muted", text: "text-muted-foreground", label: "Expired" },
  CANCELLED: { bg: "bg-muted", text: "text-muted-foreground", label: "Cancelled" },
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const config = statusConfig[status]
  return (
    <span
      role="status"
      aria-label={config.label}
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${config.bg} ${config.text}`}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" />
      {config.label}
    </span>
  )
}
