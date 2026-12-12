"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { cloudSaveLabel, confirmSave } from "./save-feedback"
import { getSupabase } from "./supabase"

type Row = { id: string }
type Table = "dado_clients" | "dado_appointments" | "dado_cases" | "dado_tasks" | "dado_profiles"
type StoredRow = { id: string; revision: number; payload: Record<string, unknown> }
const pageSize = 250

export function useCloudRows<T extends Row>(table: Table, owner: string) {
  const [items, setItems] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(false)
  const [writeError, setWriteError] = useState(false)
  const [reloadId, setReloadId] = useState(0)
  const active = useRef(true)
  const queue = useRef(Promise.resolve())
  const rows = useRef<T[]>([])
  const revisions = useRef(new Map<string, number>())
  const replace = useCallback((data: T[]) => {
    rows.current = data
    setItems(data)
  }, [])

  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  }, [])

  useEffect(() => {
    const abort = new AbortController()
    setLoading(true)
    setLoadError(false)
    async function read() {
      const client = getSupabase()
      if (!client) throw new Error("Unavailable")
      const data: T[] = []
      const versions = new Map<string, number>()
      for (let offset = 0;; offset += pageSize) {
        const response = await client.from(table).select("id,payload,revision").eq("user_id", owner)
          .order("id").range(offset, offset + pageSize - 1).abortSignal(abort.signal)
        if (response.error) throw response.error
        const batch = response.data as StoredRow[]
        data.push(...batch.map((row) => {
          versions.set(row.id, row.revision)
          return { ...row.payload, id: row.id } as T
        }))
        if (batch.length < pageSize) break
      }
      if (!abort.signal.aborted) {
        revisions.current = versions
        replace(data)
      }
    }
    read().catch(() => {
      if (!abort.signal.aborted) setLoadError(true)
    }).finally(() => {
      if (!abort.signal.aborted) setLoading(false)
    })
    return () => abort.abort()
  }, [table, owner, reloadId, replace])

  function schedule(task: () => Promise<boolean>): Promise<boolean> {
    const run = queue.current.then(task).catch(() => false).then((success) => {
      if (!success && active.current) setWriteError(true)
      return success
    })
    queue.current = run.then(() => undefined)
    return run
  }

  async function save(item: T, insert: boolean) {
    const client = getSupabase()
    if (!client || !active.current) return false
    const { id, ...payload } = item
    const response = insert
      ? await client.from(table).insert({ id, user_id: owner, payload }).select("id,revision").single()
      : await client.from(table).update({ payload }).eq("user_id", owner).eq("id", id)
        .eq("revision", revisions.current.get(id) ?? 0)
        .select("id,revision").single()
    if (response.error || !response.data) return false
    if (active.current) {
      revisions.current.set(id, response.data.revision as number)
      replace(insert ? [...rows.current, item] : rows.current.map((row) => row.id === id ? item : row))
      const tone = insert ? "create" : "edit"
      confirmSave(cloudSaveLabel(table, tone, !!("legalDeadline" in item && item.legalDeadline)), tone)
    }
    return true
  }

  const insert = (item: T) => schedule(() => save(item, true))
  const patch = (id: string, data: Partial<T>) => schedule(async () => {
    const previous = rows.current.find((item) => item.id === id)
    return previous ? save({ ...previous, ...data, id }, false) : false
  })
  const remove = (id: string) => schedule(async () => {
    const client = getSupabase()
    if (!client || !active.current) return false
    const { data, error } = await client.from(table).delete().eq("user_id", owner).eq("id", id)
      .eq("revision", revisions.current.get(id) ?? 0).select("id").single()
    if (error || !data) return false
    if (active.current) {
      revisions.current.delete(id)
      const item = rows.current.find(row => row.id === id)
      replace(rows.current.filter((item) => item.id !== id))
      confirmSave(cloudSaveLabel(table, "remove", !!(item && "legalDeadline" in item && item.legalDeadline)), "remove")
    }
    return true
  })
  return { items, loading, loadError, writeError, reload: () => {
    void queue.current.then(() => {
      if (!active.current) return
      setWriteError(false)
      setReloadId((n) => n + 1)
    })
  }, dismissError: () => setWriteError(false), insert, patch, remove }
}

export type CloudState = Pick<ReturnType<typeof useCloudRows>, "loading" | "loadError" | "writeError" | "reload" | "dismissError">
