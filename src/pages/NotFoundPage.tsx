import { Link } from "react-router-dom"

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background gap-4">
      <h1 className="text-4xl font-bold text-foreground">404</h1>
      <p className="text-muted-foreground">Page not found</p>
      <Link to="/dashboard" className="text-sm text-primary hover:underline">
        ← Back to Dashboard
      </Link>
    </div>
  )
}
