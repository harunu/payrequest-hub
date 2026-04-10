import { useState, useEffect } from "react"
import { useParams, Link } from "react-router-dom"
import { ArrowLeftRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { RequestStatusBadge } from "@/components/RequestStatusBadge"
import { AmountDisplay } from "@/components/AmountDisplay"
import { ExpirationCountdown } from "@/components/ExpirationCountdown"
import { PaymentConfirmation } from "@/components/PaymentConfirmation"
import { PageSpinner } from "@/components/PageSpinner"
import { useAuth } from "@/context/AuthContext"
import { getPublicRequest, payRequest, declineRequest } from "@/lib/api"
import { formatAmount } from "@/lib/formatters"
import type { PublicRequest } from "@/types"

export default function PublicRequestPage() {
  const { id } = useParams<{ id: string }>()
  const { user, isLoading: authLoading } = useAuth()
  const [request, setRequest] = useState<PublicRequest | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [actionState, setActionState] = useState<"idle" | "paying" | "paid" | "declined">("idle")

  useEffect(() => {
    if (!id) return
    getPublicRequest(id).then(r => { setRequest(r); setIsLoading(false) }).catch(() => setIsLoading(false))
  }, [id])

  if (isLoading || authLoading) return <PageSpinner />
  if (!request) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Request not found.</div>

  const isPending = request.display_status === "PENDING"
  const isExpired = request.display_status === "EXPIRED"
  // In a real app, we'd check if the user is the actual recipient
  const isRecipient = !!user

  if (actionState === "paid") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
        <PaymentConfirmation senderName={request.sender_name} amount={request.amount} />
      </div>
    )
  }

  const handlePay = async () => {
    if (!id) return
    setActionState("paying")
    try {
      await payRequest(id)
      setActionState("paid")
    } catch {
      setActionState("idle")
    }
  }

  const handleDecline = async () => {
    if (!id) return
    await declineRequest(id)
    setActionState("declined")
    setRequest(prev => prev ? { ...prev, display_status: "DECLINED" } : prev)
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="mb-6 flex items-center gap-2 text-lg font-bold text-foreground">
        <ArrowLeftRight className="h-5 w-5 text-primary" />
        PayRequest
      </div>

      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm">
        <p className="mb-4 text-center text-sm text-muted-foreground">
          <span className="font-semibold text-foreground">{request.sender_name}</span> is requesting money
        </p>

        <div className="mb-4 flex flex-col items-center gap-3">
          <AmountDisplay amount={request.amount} size="xl" />
          {!isPending && <RequestStatusBadge status={request.display_status} />}
          {request.note && <p className="text-sm italic text-muted-foreground">{request.note}</p>}
        </div>

        {isPending && !isExpired && (
          <div className="mb-4">
            <ExpirationCountdown expiresAt={request.expires_at} />
          </div>
        )}

        {/* CTA */}
        {!user && isPending && (
          <div className="space-y-3 text-center">
            <p className="text-sm text-muted-foreground">Log in to pay or decline</p>
            <Link to={`/login?next=/request/${id}/public`}>
              <Button className="w-full">Log in with Email</Button>
            </Link>
          </div>
        )}

        {user && isRecipient && isPending && actionState !== "declined" && (
          <div className="flex flex-col gap-3">
            <Button className="w-full" onClick={handlePay} disabled={actionState === "paying"}>
              {actionState === "paying" ? (
                <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Processing…</>
              ) : (
                `Pay ${formatAmount(request.amount)}`
              )}
            </Button>
            <Button variant="outline" className="w-full text-destructive hover:text-destructive" onClick={handleDecline}>
              Decline
            </Button>
          </div>
        )}

        {actionState === "declined" && (
          <p className="text-center text-sm text-muted-foreground">Request declined.</p>
        )}
      </div>
    </div>
  )
}
