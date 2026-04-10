import { Loader2 } from "lucide-react"

export function PageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background" aria-busy="true" aria-live="polite">
      <Loader2 className="h-8 w-8 animate-spin text-primary" />
    </div>
  )
}
