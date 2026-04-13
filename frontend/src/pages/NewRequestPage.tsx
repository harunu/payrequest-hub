import { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowLeft, Loader2, CheckCircle2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { validateRecipientContact, validateAmount, validateNote } from "@/lib/validators"
import { createRequest } from "@/lib/api"
import { formatAmount } from "@/lib/formatters"

export default function NewRequestPage() {
  const navigate = useNavigate()
  const [recipient, setRecipient] = useState("")
  const [amount, setAmount] = useState("")
  const [note, setNote] = useState("")
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [success, setSuccess] = useState<{ amount: string; recipient: string } | null>(null)

  // Auto-redirect to dashboard 1.5s after successful creation
  useEffect(() => {
    if (!success) return
    const t = setTimeout(() => navigate("/dashboard"), 1500)
    return () => clearTimeout(t)
  }, [success, navigate])

  const validateField = (field: string, value: string) => {
    let err: string | null = null
    if (field === "recipient") err = validateRecipientContact(value)
    if (field === "amount") err = validateAmount(value)
    if (field === "note") err = validateNote(value)
    setErrors(prev => ({ ...prev, [field]: err }))
    return err
  }

  const handleBlur = (field: string, value: string) => {
    setTouched(prev => ({ ...prev, [field]: true }))
    validateField(field, value)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTouched({ recipient: true, amount: true, note: true })
    const recipientErr = validateField("recipient", recipient)
    const amountErr = validateField("amount", amount)
    const noteErr = validateField("note", note)
    if (recipientErr || amountErr || noteErr) return

    setIsLoading(true)
    try {
      // Normalize amount to "XX.XX"
      const [d, c] = amount.split(".")
      const normalizedAmount = `${d}.${(c ?? "00").padEnd(2, "0")}`
      await createRequest({ recipient_contact: recipient, amount: normalizedAmount, note: note || undefined })
      setSuccess({ amount: normalizedAmount, recipient })
    } catch (err: unknown) {
      const apiError = (err as { error?: string })?.error
      setErrors(prev => ({ ...prev, form: apiError ?? "Something went wrong. Please try again." }))
    } finally {
      setIsLoading(false)
    }
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-xl bg-card p-8 shadow-sm">
          <div className="flex flex-col items-center gap-4 text-center">
            <CheckCircle2 className="h-12 w-12 text-success animate-scale-in" />
            <h2 className="text-xl font-semibold text-foreground">Request sent!</h2>
            <p className="text-muted-foreground">
              Your request for {formatAmount(success.amount)} has been sent to {success.recipient}
            </p>
            <Button variant="outline" onClick={() => navigate("/dashboard")}>
              View in Dashboard →
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="mx-auto max-w-md">
        <button
          onClick={() => navigate("/dashboard")}
          className="mb-4 flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          aria-label="Back to dashboard"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <h1 className="mb-6 text-2xl font-bold text-foreground">New Payment Request</h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="recipient">Send request to</Label>
            <Input
              id="recipient"
              name="recipient_contact"
              placeholder="Email or phone number (+1 415 555 0101)"
              value={recipient}
              onChange={e => { setRecipient(e.target.value); if (touched.recipient) validateField("recipient", e.target.value) }}
              onBlur={() => handleBlur("recipient", recipient)}
              className="text-base"
            />
            <p className="text-xs text-muted-foreground">We'll notify them when you send the request</p>
            {touched.recipient && errors.recipient && (
              <p className="text-sm text-destructive">{errors.recipient}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">$</span>
              <Input
                id="amount"
                name="amount"
                placeholder="0.00"
                value={amount}
                onChange={e => { setAmount(e.target.value); if (touched.amount) validateField("amount", e.target.value) }}
                onBlur={() => handleBlur("amount", amount)}
                className="pl-8 text-2xl font-bold"
                inputMode="decimal"
              />
            </div>
            {touched.amount && errors.amount && (
              <p className="text-sm text-destructive">{errors.amount}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="note">Note (optional)</Label>
            <Textarea
              id="note"
              name="note"
              placeholder="What's this for? e.g. Dinner, Rent…"
              rows={3}
              value={note}
              onChange={e => { setNote(e.target.value); if (touched.note) validateField("note", e.target.value) }}
              onBlur={() => handleBlur("note", note)}
              className="text-base"
            />
            <div className="flex justify-end">
              <span className={`text-xs ${note.length > 200 ? "text-destructive" : "text-muted-foreground"}`}>
                {note.length} / 200
              </span>
            </div>
            {touched.note && errors.note && (
              <p className="text-sm text-destructive">{errors.note}</p>
            )}
          </div>

          {errors.form && <p className="text-sm text-destructive">{errors.form}</p>}

          <Button type="submit" className="w-full" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {isLoading ? "Sending…" : "Send Request"}
          </Button>
        </form>
      </div>
    </div>
  )
}
