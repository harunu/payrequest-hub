import { useState, useEffect } from "react"
import { useParams, useNavigate, Link } from "react-router-dom"
import { ArrowLeft, Loader2, XCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Navbar } from "@/components/Navbar"
import { RequestStatusBadge } from "@/components/RequestStatusBadge"
import { AmountDisplay } from "@/components/AmountDisplay"
import { ExpirationCountdown } from "@/components/ExpirationCountdown"
import { PaymentConfirmation } from "@/components/PaymentConfirmation"
import { CopyButton } from "@/components/CopyButton"
import { ConfirmModal } from "@/components/ConfirmModal"
import { PageSpinner } from "@/components/PageSpinner"
import { useAuth } from "@/context/AuthContext"
import { getRequest, payRequest, declineRequest, cancelRequest } from "@/lib/api"
import { formatDate, formatAmount } from "@/lib/formatters"
import type { PaymentRequest, RequestStatus } from "@/types"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [request, setRequest] = useState<PaymentRequest | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [actionState, setActionState] = useState<"idle" | "paying" | "paid" | "declining" | "declined" | "cancelled">("idle")
  const [showCancelModal, setShowCancelModal] = useState(false)
  const [showDeclineModal, setShowDeclineModal] = useState(false)

  useEffect(() => {
    if (!id) return
    getRequest(id).then(r => { setRequest(r); setIsLoading(false) }).catch(() => setIsLoading(false))
  }, [id])

  if (isLoading) return <><Navbar /><PageSpinner /></>
  if (!request) return <><Navbar /><div className="pt-20 text-center text-muted-foreground">Request not found.</div></>

  const isOutgoing = request.sender_id === user?.id
  const isIncoming = !isOutgoing
  const isPending = request.display_status === "PENDING"

  const handlePay = async () => {
    setActionState("paying")
    try {
      const [updated] = await Promise.all([
        payRequest(request.id),
        new Promise(resolve => setTimeout(resolve, 2000)), // min 2s loading per spec
      ])
      setRequest(updated as typeof request)
      setActionState("paid")
    } catch {
      setActionState("idle")
    }
  }

  const handleDecline = async () => {
    setShowDeclineModal(false)
    setActionState("declining")
    try {
      const updated = await declineRequest(request.id)
      setRequest(updated)
      setActionState("declined")
    } catch {
      setActionState("idle")
    }
  }

  const handleCancel = async () => {
    setShowCancelModal(false)
    const updated = await cancelRequest(request.id)
    setRequest(updated)
    setActionState("cancelled")
  }

  const handleDevStateChange = (status: string) => {
    const s = status as RequestStatus
    setRequest(prev => prev ? {
      ...prev,
      display_status: s,
      status: s === "EXPIRED" ? "PENDING" : s as PaymentRequest["status"],
      is_expired: s === "EXPIRED",
    } : prev)
    setActionState("idle")
  }

  // Terminal action states
  if (actionState === "paid") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto max-w-lg px-4 pt-20 pb-8">
          <PaymentConfirmation senderName={request.sender_name} amount={request.amount} />
          <div className="mt-4 flex flex-col items-center gap-3 text-center">
            <RequestStatusBadge status="PAID" />
            <Link to="/dashboard" className="text-sm text-primary hover:underline">← Back to Dashboard</Link>
          </div>
        </main>
      </div>
    )
  }

  if (actionState === "declined") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex max-w-lg flex-col items-center px-4 pt-20 pb-8">
          <XCircle className="h-16 w-16 text-destructive animate-scale-in" />
          <p className="mt-4 text-xl font-semibold text-foreground">Request declined</p>
          <Link to="/dashboard" className="mt-4 text-sm text-primary hover:underline">← Back to Dashboard</Link>
        </main>
      </div>
    )
  }

  if (actionState === "cancelled") {
    return (
      <div className="min-h-screen bg-background">
        <Navbar />
        <main className="mx-auto flex max-w-lg flex-col items-center px-4 pt-20 pb-8">
          <XCircle className="h-16 w-16 text-muted-foreground animate-scale-in" />
          <p className="mt-4 text-xl font-semibold text-foreground">Request cancelled</p>
          <Link to="/dashboard" className="mt-4 text-sm text-primary hover:underline">← Back to Dashboard</Link>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-lg px-4 pt-20 pb-8">
        <div className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
          <button onClick={() => navigate("/dashboard")} className="hover:text-foreground" aria-label="Back">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <Link to="/dashboard" className="hover:underline">Dashboard</Link>
          <span>→</span>
          <span className="text-foreground">Request</span>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
          {/* Amount hero */}
          <div className="mb-6 flex flex-col items-center gap-3 text-center">
            <AmountDisplay amount={request.amount} size="xl" />
            <RequestStatusBadge status={request.display_status} />
            {request.note ? (
              <p className="italic text-muted-foreground">{request.note}</p>
            ) : (
              <p className="text-sm text-muted-foreground/60">No note provided</p>
            )}
          </div>

          {/* Info grid */}
          <div className="mb-6 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">From</span>
              <span className="text-right text-foreground">{request.sender_name} ({request.sender_email})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">To</span>
              <span className="text-right text-foreground">{request.recipient_email ?? request.recipient_phone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Requested</span>
              <span className="text-right text-foreground">{formatDate(request.created_at)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Expires</span>
              <span className="text-right text-foreground">{formatDate(request.expires_at)}</span>
            </div>
          </div>

          {/* Expiration countdown */}
          {isPending && !request.is_expired && (
            <div className="mb-6">
              <ExpirationCountdown expiresAt={request.expires_at} />
            </div>
          )}

          {/* Shareable link (outgoing only) */}
          {isOutgoing && (
            <div className="mb-6 space-y-2">
              <label className="text-sm font-medium text-foreground">Shareable link</label>
              <div className="flex gap-2">
                <Input value={request.shareable_url} readOnly className="text-sm" />
                <CopyButton text={request.shareable_url} />
              </div>
            </div>
          )}

          {/* Actions */}
          {isIncoming && isPending && !request.is_expired && (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button className="flex-1" onClick={handlePay} disabled={actionState === "paying"}>
                {actionState === "paying" ? (
                  <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing…</>
                ) : (
                  `Pay ${formatAmount(request.amount)}`
                )}
              </Button>
              <Button variant="outline" className="flex-1 text-destructive hover:text-destructive" onClick={() => setShowDeclineModal(true)} disabled={actionState === "declining"}>
                {actionState === "declining" ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Declining…</> : "Decline"}
              </Button>
            </div>
          )}

          {isOutgoing && isPending && !request.is_expired && (
            <Button
              variant="outline"
              className="w-full text-destructive hover:text-destructive"
              onClick={() => setShowCancelModal(true)}
            >
              Cancel Request
            </Button>
          )}

          {request.display_status === "EXPIRED" && (
            <p className="text-center text-sm text-muted-foreground">
              This request expired on {formatDate(request.expires_at)}
            </p>
          )}
        </div>

        {/* Dev state switcher */}
        {import.meta.env.DEV && (
          <div className="mt-4 rounded-lg border border-dashed border-border p-3">
            <p className="mb-2 text-xs font-semibold text-muted-foreground">🛠 Dev: Preview state</p>
            <Select value={request.display_status} onValueChange={handleDevStateChange}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="DECLINED">Declined</SelectItem>
                <SelectItem value="EXPIRED">Expired</SelectItem>
                <SelectItem value="CANCELLED">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </main>

      <ConfirmModal
        isOpen={showCancelModal}
        title="Cancel this request?"
        body={`This will cancel your ${formatAmount(request.amount)} request to ${request.recipient_email ?? request.recipient_phone ?? "the recipient"}.`}
        confirmLabel="Yes, Cancel"
        cancelLabel="Keep Request"
        destructive
        onConfirm={handleCancel}
        onCancel={() => setShowCancelModal(false)}
      />

      <ConfirmModal
        isOpen={showDeclineModal}
        title="Decline this request?"
        body={`This will decline the ${formatAmount(request.amount)} request from ${request.sender_name}.`}
        confirmLabel="Yes, Decline"
        cancelLabel="Keep"
        destructive
        onConfirm={handleDecline}
        onCancel={() => setShowDeclineModal(false)}
      />
    </div>
  )
}
