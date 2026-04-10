import type { PaymentRequest } from "@/types"
import { RequestStatusBadge } from "./RequestStatusBadge"
import { formatAmount, formatRelative, getInitials } from "@/lib/formatters"
import { Button } from "@/components/ui/button"

type RequestCardProps = {
  request: PaymentRequest
  role: "sent" | "received"
  onClick: () => void
  onPay?: () => void
  onDecline?: () => void
}

export function RequestCard({ request, role, onClick, onPay, onDecline }: RequestCardProps) {
  const contactName = role === "sent"
    ? (request.recipient_email ?? request.recipient_phone ?? "Unknown")
    : request.sender_name
  const contactEmail = role === "sent"
    ? (request.recipient_email ?? request.recipient_phone ?? "")
    : request.sender_email

  const truncatedNote = request.note
    ? request.note.length > 40 ? request.note.substring(0, 40) + "…" : request.note
    : null

  return (
    <div
      onClick={onClick}
      className="flex cursor-pointer items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/50"
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick() } }}
    >
      <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
        {getInitials(contactName)}
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium text-foreground">{contactEmail}</span>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold text-foreground">{formatAmount(request.amount)}</span>
          {truncatedNote && (
            <span className="truncate text-xs text-muted-foreground">— {truncatedNote}</span>
          )}
        </div>
      </div>

      <div className="flex flex-shrink-0 flex-col items-end gap-2">
        <RequestStatusBadge status={request.display_status} />
        <span className="text-xs text-muted-foreground">{formatRelative(request.created_at)}</span>
        {role === "received" && request.display_status === "PENDING" && (
          <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
            <Button size="sm" className="h-7 text-xs" onClick={onPay}>Pay</Button>
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={onDecline}>Decline</Button>
          </div>
        )}
      </div>
    </div>
  )
}
