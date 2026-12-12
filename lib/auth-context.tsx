"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import type { User as SupabaseUser } from "@supabase/supabase-js"
import { useRouter } from "next/navigation"
import { getSupabase } from "./supabase"
import { disablePush } from "./push-browser"

type User = { id: string; name: string; email: string; registeredAt: string }
type SignupResult = "signed-in" | "confirm-email" | "email-invalid" | "email-not-authorized" | "rate-limited" | "password-invalid" | "failed"
type LoginResult = "signed-in" | "confirm-email" | "failed"

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<LoginResult>
  signup: (name: string, email: string, password: string) => Promise<SignupResult>
  logout: () => Promise<void>
  isLoading: boolean
  configured: boolean
  recovering: boolean
  sendReset: (email: string) => Promise<boolean>
  finishReset: (password: string) => Promise<boolean>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)
const normalizeEmail = (email: string) => email.trim().toLowerCase()

function userView(account: SupabaseUser): User {
  const name = account.user_metadata?.full_name
  return {
    id: account.id,
    name: typeof name === "string" && name.trim() ? name : "المستخدم",
    email: account.email ?? "",
    registeredAt: account.created_at,
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [configured, setConfigured] = useState(false)
  const [recovering, setRecovering] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const client = getSupabase()
    setConfigured(!!client)
    if (!client) {
      setIsLoading(false)
      return
    }
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setRecovering(true)
      if (event === "SIGNED_OUT") setRecovering(false)
      setUser(session?.user ? userView(session.user) : null)
      setIsLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  const login = async (email: string, password: string): Promise<LoginResult> => {
    const client = getSupabase()
    if (!client) return "failed"
    try {
      const { error } = await client.auth.signInWithPassword({ email: normalizeEmail(email), password })
      if (error) return error.code === "email_not_confirmed" ? "confirm-email" : "failed"
      router.replace("/dashboard")
      return "signed-in"
    } catch { return "failed" }
  }

  const signup = async (name: string, email: string, password: string): Promise<SignupResult> => {
    const client = getSupabase()
    if (!client || password.length < 8 || new TextEncoder().encode(password).length > 72 || !name.trim()) return "failed"
    try {
      const { data, error } = await client.auth.signUp({
        email: normalizeEmail(email), password,
        options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin },
      })
      if (error) {
        if (error.code === "email_address_invalid") return "email-invalid"
        if (error.code === "email_address_not_authorized") return "email-not-authorized"
        if (error.code === "over_email_send_rate_limit" || error.code === "over_request_rate_limit") return "rate-limited"
        if (error.code === "weak_password" || error.code === "validation_failed") return "password-invalid"
        return "failed"
      }
      if (!data.session) return "confirm-email"
      router.replace("/dashboard")
      return "signed-in"
    } catch { return "failed" }
  }

  const logout = async () => {
    try {
      if (user) await disablePush(user.id).catch(() => undefined)
      const error = (await getSupabase()?.auth.signOut({ scope: "local" }))?.error
      if (error) {
        window.alert("تعذّر تسجيل الخروج. تحقّق من الاتصال وحاول مجدداً.")
        return
      }
      setUser(null)
      setRecovering(false)
      router.replace("/")
    } catch {
      window.alert("تعذّر تسجيل الخروج. تحقّق من الاتصال وحاول مجدداً.")
    }
  }

  const sendReset = async (email: string) => {
    const client = getSupabase()
    if (!client) return false
    try {
      const { error } = await client.auth.resetPasswordForEmail(normalizeEmail(email), {
        redirectTo: window.location.origin + "/reset-password",
      })
      return !error
    } catch { return false }
  }

  const finishReset = async (password: string) => {
    const client = getSupabase()
    if (!client || !recovering || password.length < 8 || new TextEncoder().encode(password).length > 72) return false
    try {
      const { error } = await client.auth.updateUser({ password })
      if (error) return false
      setRecovering(false)
      router.replace("/dashboard")
      return true
    } catch { return false }
  }

  return <AuthContext.Provider value={{ user, login, signup, logout, isLoading, configured, recovering, sendReset, finishReset }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
