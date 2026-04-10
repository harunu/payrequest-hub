import { Receipt } from "lucide-react"

export function EmptyState({ tab }: { tab: "sent" | "received" }) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <Receipt className="h-12 w-12 text-muted-foreground/40" />
      <h3 className="text-lg font-semibold text-foreground">No requests yet</h3>
      <p className="text-sm text-muted-foreground">
        {tab === "sent"
          ? "You haven't sent any payment requests yet. Tap \"Request Money\" to get started."
          : "You don't have any incoming payment requests."}
      </p>
    </div>
  )
}
