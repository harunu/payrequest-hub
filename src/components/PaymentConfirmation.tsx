import { CheckCircle2 } from "lucide-react"
import { formatAmount } from "@/lib/formatters"

export function PaymentConfirmation({ senderName, amount }: { senderName: string; amount: string }) {
  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <div className="animate-scale-in">
        <CheckCircle2 className="h-16 w-16 text-success" />
      </div>
      <div>
        <p className="text-xl font-semibold text-foreground">Payment sent!</p>
        <p className="mt-1 text-muted-foreground">
          Payment of {formatAmount(amount)} sent to {senderName}!
        </p>
      </div>
    </div>
  )
}
