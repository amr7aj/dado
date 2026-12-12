"use client"

import { dateKey } from "@/lib/calendar-date"
import { createContext, useContext, type ReactNode } from "react"
import type { Appointment, Client } from "./types"
import { useCloudRows } from "./cloud-rows"
import { WorkspaceStatus } from "./workspace-status"
import { useAuth } from "./auth-context"

interface AppointmentsContextType {
  appointments: Appointment[]
  clients: Client[]
  addAppointment: (appointment: Omit<Appointment, "id" | "createdAt" | "userId">) => Promise<boolean>
  updateAppointment: (id: string, appointment: Partial<Appointment>) => Promise<boolean>
  deleteAppointment: (id: string) => Promise<boolean>
  addClient: (client: Omit<Client, "id">) => Promise<Client | undefined>
  updateClient: (id: string, client: Partial<Client>) => Promise<boolean>
  deleteClient: (id: string) => Promise<boolean>
  getAppointmentsByDate: (date: string) => Appointment[]
  getUpcomingAppointments: () => Appointment[]
  getTodayAppointments: () => Appointment[]
}

const AppointmentsContext = createContext<AppointmentsContextType | undefined>(undefined)


export function AppointmentsProvider({ children }: { children: ReactNode }) {
  const { user, recovering } = useAuth()
  if (!user || recovering) return <>{children}</>
  return <AccountAppointments key={user.id} owner={user.id}>{children}</AccountAppointments>
}

const empty: AppointmentsContextType = {
  appointments: [], clients: [],
  addAppointment: async () => false, updateAppointment: async () => false, deleteAppointment: async () => false,
  addClient: async () => undefined, updateClient: async () => false, deleteClient: async () => false,
  getAppointmentsByDate: () => [], getUpcomingAppointments: () => [], getTodayAppointments: () => [],
}

function AccountAppointments({ owner, children }: { owner: string; children: ReactNode }) {
  const appointmentRows = useCloudRows<Appointment>("dado_appointments", owner)
  const clientRows = useCloudRows<Client>("dado_clients", owner)
  const appointments = appointmentRows.items
  const clients = clientRows.items

  const addAppointment: AppointmentsContextType["addAppointment"] = (appointment) =>
    appointmentRows.insert({ ...appointment, id: crypto.randomUUID(), createdAt: new Date().toISOString(), userId: owner })

  const addClient: AppointmentsContextType["addClient"] = async (client) => {
    const item = { ...client, id: crypto.randomUUID() }
    return await clientRows.insert(item) ? item : undefined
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
    <WorkspaceStatus sources={[appointmentRows, clientRows]}>
    <AppointmentsContext.Provider
      value={{
        appointments,
        clients,
        addAppointment,
        updateAppointment: appointmentRows.patch,
        deleteAppointment: appointmentRows.remove,
        addClient,
        updateClient: clientRows.patch,
        deleteClient: clientRows.remove,
        getAppointmentsByDate,
        getUpcomingAppointments,
        getTodayAppointments,
      }}
    >
      {children}
    </AppointmentsContext.Provider>
    </WorkspaceStatus>
  )
}

export function useAppointments() {
  const context = useContext(AppointmentsContext)
  return context ?? empty
}
