import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
import { ArrowLeftRight, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/context/AuthContext"
import { validateEmail } from "@/lib/validators"

export default function LoginPage() {
  const [email, setEmail] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isSent, setIsSent] = useState(false)
  const { login, devLogin } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const next = searchParams.get("next") ?? "/dashboard"
  const isDockerMode = import.meta.env.VITE_DOCKER_MODE === "true"

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    const validationError = validateEmail(email)
    if (validationError) { setError(validationError); return }
    setIsLoading(true)
    try {
      await login(email)
      setIsSent(true)
    } catch {
      setError("Something went wrong. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDevLogin = async (devEmail: string) => {
    setIsLoading(true)
    try {
      await devLogin(devEmail)
      navigate(next, { replace: true })
    } catch {
      setError("Dev login failed.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl bg-card p-8 shadow-md">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <div className="flex items-center gap-2 text-2xl font-bold text-foreground">
            <ArrowLeftRight className="h-6 w-6 text-primary" />
            PayRequest
          </div>
          <p className="text-base font-medium text-foreground">Request money from friends, simply.</p>
          <p className="text-sm text-muted-foreground">Enter your email to receive a magic login link</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => { setEmail(e.target.value); setError(null) }}
              disabled={isSent}
              className="text-base"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>

          {isSent ? (
            <div className="rounded-lg bg-green-50 p-3 text-center text-sm font-medium text-green-700">
              ✓ Check your inbox! The link expires in 10 minutes.
            </div>
          ) : (
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Send Magic Link
            </Button>
          )}
        </form>

        {isDockerMode && (
          <div className="mt-6 rounded-lg border border-warning/30 bg-warning/10 p-4">
            <p className="mb-3 text-xs font-semibold text-warning">⚡ Local Dev — Quick Login:</p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={() => handleDevLogin("testuser1@example.com")}
                disabled={isLoading}
              >
                Login as testuser1
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={() => handleDevLogin("testuser2@example.com")}
                disabled={isLoading}
              >
                Login as testuser2
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
