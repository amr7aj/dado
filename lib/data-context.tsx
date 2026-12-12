"use client"

import { createContext, useContext, type ReactNode } from "react"
import type { Case, Task, LawyerProfile } from "./types"
import { useAuth } from "./auth-context"
import { useAppointments } from "./appointments-context"
import { useCloudRows } from "./cloud-rows"
import { WorkspaceStatus } from "./workspace-status"

interface DataContextType {
  cases: Case[]
  tasks: Task[]
  profile: LawyerProfile | null
  addCase: (caseData: Omit<Case, "id" | "createdAt" | "userId">) => Promise<boolean>
  updateCase: (id: string, caseData: Partial<Case>) => Promise<boolean>
  deleteCase: (id: string) => Promise<boolean>
  addTask: (task: Omit<Task, "id" | "createdAt" | "userId">) => Promise<boolean>
  updateTask: (id: string, task: Partial<Task>) => Promise<boolean>
  deleteTask: (id: string) => Promise<boolean>
  updateProfile: (profile: Partial<LawyerProfile>) => Promise<boolean>
}
const fail = async () => false
const empty: DataContextType = {
  cases: [], tasks: [], profile: null,
  addCase: fail, updateCase: fail, deleteCase: fail,
  addTask: fail, updateTask: fail, deleteTask: fail, updateProfile: fail,
}
const DataContext = createContext<DataContextType>(empty)

export function DataProvider({ children }: { children: ReactNode }) {
  const { user, recovering } = useAuth()
  if (!user || recovering) return <>{children}</>
  return <AccountData key={user.id} owner={user.id} name={user.name}>{children}</AccountData>
}

function AccountData({ owner, name, children }: { owner: string; name: string; children: ReactNode }) {
  const { cloudSources } = useAppointments()
  const caseRows = useCloudRows<Case>("dado_cases", owner)
  const taskRows = useCloudRows<Task>("dado_tasks", owner)
  const profileRows = useCloudRows<LawyerProfile>("dado_profiles", owner)
  const profile = profileRows.items[0] ?? null

  return (
    <WorkspaceStatus sources={[...cloudSources, caseRows, taskRows, profileRows]}>
      <DataContext.Provider value={{
        cases: caseRows.items,
        tasks: taskRows.items,
        profile,
        addCase: (data) => caseRows.insert({ ...data, id: crypto.randomUUID(), createdAt: new Date().toISOString(), userId: owner }),
        addTask: (data) => taskRows.insert({ ...data, id: crypto.randomUUID(), createdAt: new Date().toISOString(), userId: owner }),
        updateCase: caseRows.patch,
        updateTask: taskRows.patch,
        deleteCase: caseRows.remove,
        deleteTask: taskRows.remove,
        updateProfile: (data) => profile
          ? profileRows.patch(owner, data)
          : profileRows.insert({ name, ...data, id: owner, userId: owner }),
      }}>
        {children}
      </DataContext.Provider>
    </WorkspaceStatus>
  )
}

export function useData() {
  return useContext(DataContext)
}
