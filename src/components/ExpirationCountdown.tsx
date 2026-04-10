import { useEffect, useState } from "react"
import { Clock } from "lucide-react"
import { formatCountdown } from "@/lib/formatters"

export function ExpirationCountdown({ expiresAt }: { expiresAt: string }) {
  const [text, setText] = useState(() => formatCountdown(expiresAt))
  const isExpired = text === "Expired"

  useEffect(() => {
    const interval = setInterval(() => {
      setText(formatCountdown(expiresAt))
    }, 60000)
    return () => clearInterval(interval)
  }, [expiresAt])

  return (
    <div className={`flex items-center gap-1.5 text-sm ${isExpired ? "text-muted-foreground" : "text-amber-600"}`}>
      <Clock className="h-4 w-4" />
      <span>{isExpired ? "Expired" : `Expires in ${text}`}</span>
    </div>
  )
}
