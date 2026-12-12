"use client"

import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { makeDemoPassword, verifyDemoPassword, type DemoPassword } from "./demo-password"
import { readList, readLocal } from "./demo-storage"

interface User {
  id: string
  name: string
  email: string
  registeredAt?: string
  blocked?: boolean
}

type Account = User & { password?: string; verifier?: DemoPassword }

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<boolean>
  signup: (name: string, email: string, password: string) => Promise<boolean>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)
const accountsKey = "lawyer-agenda-users"
const sessionKey = "lawyer-agenda-user"
const normalizeEmail = (email: string) => email.trim().toLowerCase()

function accountView({ id, name, email, registeredAt }: User): User {
  return { id, name, email, registeredAt }
}

function accounts() {
  return readList<Account>(accountsKey).filter((a) => a && typeof a.id === "string" && typeof a.email === "string")
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const session = readLocal<Partial<User> | null>(sessionKey, null)
    const account = accounts().find((a) => a.id === session?.id && !a.blocked)
    setUser(account ? accountView(account) : null)
    setIsLoading(false)
  }, [])

  const openSession = (account: User) => {
    const profile = accountView(account)
    localStorage.setItem(sessionKey, JSON.stringify(profile))
    setUser(profile)
    router.replace("/dashboard")
  }

  const login = async (email: string, password: string) => {
    try {
      const match = accounts().find((a) => normalizeEmail(a.email) === normalizeEmail(email))
      if (!match || match.blocked) return false
      if (match.verifier) {
        if (!(await verifyDemoPassword(password, match.verifier))) return false
      } else {
        if (typeof match.password !== "string" || match.password !== password) return false
        const verifier = await makeDemoPassword(password)
        const current = accounts()
        const previous = current.find((a) => a.id === match.id && a.password === password && !a.blocked)
        if (!previous) return false
        const upgraded: Account = { ...accountView(previous), verifier }
        localStorage.setItem(accountsKey, JSON.stringify(current.map((a) => a.id === match.id ? upgraded : a)))
      }
      openSession(match)
      return true
    } catch {
      return false
    }
  }

  const signup = async (name: string, email: string, password: string) => {
    try {
      const normalized = normalizeEmail(email)
      if (!name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) || password.length < 8) return false
      const verifier = await makeDemoPassword(password)
      const current = accounts()
      if (current.some((a) => normalizeEmail(a.email) === normalized)) return false
      const account: Account = { id: crypto.randomUUID(), name: name.trim(), email: normalized, verifier, registeredAt: new Date().toISOString() }
      localStorage.setItem(accountsKey, JSON.stringify([...current, account]))
      openSession(account)
      return true
    } catch {
      return false
    }
  }

  const logout = () => {
    localStorage.removeItem(sessionKey)
    setUser(null)
    router.replace("/")
  }

  return <AuthContext.Provider value={{ user, login, signup, logout, isLoading }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}
