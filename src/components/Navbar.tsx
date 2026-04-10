import { Link } from "react-router-dom"
import { ArrowLeftRight, LogOut } from "lucide-react"
import { useAuth } from "@/context/AuthContext"
import { getInitials } from "@/lib/formatters"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Navbar() {
  const { user, logout } = useAuth()

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 h-16 border-b border-border bg-card">
      <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4">
        <Link to="/dashboard" className="flex items-center gap-2 text-lg font-bold text-foreground">
          <ArrowLeftRight className="h-5 w-5 text-primary" />
          <span>PayRequest</span>
        </Link>

        {user && (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                {getInitials(user.full_name ?? user.email)}
              </div>
              <span className="hidden text-sm font-medium text-foreground sm:inline">
                {user.full_name ?? user.email}
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={logout} className="cursor-pointer">
                <LogOut className="mr-2 h-4 w-4" />
                Log out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </nav>
  )
}
