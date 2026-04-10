import React, { createContext, useContext, useState, useEffect, useCallback } from "react"
import type { AuthUser } from "@/types"
import { getMe, logout as apiLogout, devSession as apiDevSession, sendMagicLink as apiSendMagicLink } from "@/lib/api"

type AuthContextType = {
  user: AuthUser | null
  isLoading: boolean
  login: (email: string) => Promise<void>
  logout: () => Promise<void>
  devLogin: (email: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    getMe().then(u => {
      setUser(u)
      setIsLoading(false)
    }).catch(() => setIsLoading(false))
  }, [])

  const login = useCallback(async (email: string) => {
    await apiSendMagicLink(email)
  }, [])

  const logout = useCallback(async () => {
    await apiLogout()
    setUser(null)
  }, [])

  const devLogin = useCallback(async (email: string) => {
    await apiDevSession(email)
    const u = await getMe()
    setUser(u)
  }, [])

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, devLogin }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within AuthProvider")
  return ctx
}
