"use client"

import { dateKey } from "@/lib/calendar-date"
import { createContext, useContext, useState, useEffect, type ReactNode } from "react"
import type { Appointment, Client } from "./types"
import { readList } from "./demo-storage"
import { useAuth } from "./auth-context"

interface AppointmentsContextType {
  appointments: Appointment[]
  clients: Client[]
  addAppointment: (appointment: Omit<Appointment, "id" | "createdAt" | "userId">) => void
  updateAppointment: (id: string, appointment: Partial<Appointment>) => void
  deleteAppointment: (id: string) => void
  addClient: (client: Omit<Client, "id">) => Client | undefined
  updateClient: (id: string, client: Partial<Client>) => void
  deleteClient: (id: string) => void
  getAppointmentsByDate: (date: string) => Appointment[]
  getUpcomingAppointments: () => Appointment[]
  getTodayAppointments: () => Appointment[]
}

const AppointmentsContext = createContext<AppointmentsContextType | undefined>(undefined)

export function AppointmentsProvider({ children }: { children: ReactNode }) {
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const { user } = useAuth()

  useEffect(() => {
    setAppointments(user ? readList<Appointment>(`appointments-${user.id}`) : [])
    setClients(user ? readList<Client>(`clients-${user.id}`) : [])
  }, [user])

  const saveAppointments = (newAppointments: Appointment[]) => {
    if (user) {
      localStorage.setItem(`appointments-${user.id}`, JSON.stringify(newAppointments))
      setAppointments(newAppointments)
    }
  }

  const saveClients = (newClients: Client[]) => {
    if (user) {
      localStorage.setItem(`clients-${user.id}`, JSON.stringify(newClients))
      setClients(newClients)
    }
  }

  const addAppointment = (appointment: Omit<Appointment, "id" | "createdAt" | "userId">) => {
    if (!user) return

    const newAppointment: Appointment = {
      ...appointment,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      userId: user.id,
    }

    saveAppointments([...appointments, newAppointment])
  }

  const updateAppointment = (id: string, updatedData: Partial<Appointment>) => {
    const updated = appointments.map((apt) => (apt.id === id ? { ...apt, ...updatedData } : apt))
    saveAppointments(updated)
  }

  const deleteAppointment = (id: string) => {
    saveAppointments(appointments.filter((apt) => apt.id !== id))
  }

  const addClient = (client: Omit<Client, "id">) => {
    if (!user) return
    const newClient: Client = {
      ...client,
      id: crypto.randomUUID(),
    }
    saveClients([...clients, newClient])
    return newClient
  }

  const updateClient = (id: string, updatedData: Partial<Client>) => {
    const updated = clients.map((client) => (client.id === id ? { ...client, ...updatedData } : client))
    saveClients(updated)
  }

  const deleteClient = (id: string) => {
    saveClients(clients.filter((client) => client.id !== id))
  }

  const getAppointmentsByDate = (date: string) => {
    return appointments.filter((apt) => apt.date === date).sort((a, b) => a.time.localeCompare(b.time))
  }

  const getTodayAppointments = () => {
    const today = dateKey()
    return getAppointmentsByDate(today).filter((apt) => apt.status === "scheduled")
  }

  const getUpcomingAppointments = () => {
    const today = dateKey()
    return appointments
      .filter((apt) => apt.date >= today && apt.status === "scheduled")
      .sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date)
        if (dateCompare !== 0) return dateCompare
        return a.time.localeCompare(b.time)
      })
  }

  return (
    <AppointmentsContext.Provider
      value={{
        appointments,
        clients,
        addAppointment,
        updateAppointment,
        deleteAppointment,
        addClient,
        updateClient,
        deleteClient,
        getAppointmentsByDate,
        getUpcomingAppointments,
        getTodayAppointments,
      }}
    >
      {children}
    </AppointmentsContext.Provider>
  )
}

export function useAppointments() {
  const context = useContext(AppointmentsContext)
  if (context === undefined) {
    throw new Error("useAppointments must be used within an AppointmentsProvider")
  }
  return context
}
