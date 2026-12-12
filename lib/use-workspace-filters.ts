"use client"

import { useCallback, useEffect, useState } from "react"
import { cleanDeskFilters, emptyDeskFilters, filterStorageKey, type DeskFilters, type FilterScope } from "./workspace-filters"

export function useWorkspaceFilters(owner: string | undefined, scope: FilterScope) {
  const key = owner ? filterStorageKey(owner, scope) : ""
  const [stored, setStored] = useState<{ key: string; filters: DeskFilters }>()
  const filters = key && stored?.key === key ? stored.filters : emptyDeskFilters

  useEffect(() => {
    if (!key) { setStored(undefined); return }
    try {
      setStored({ key, filters: cleanDeskFilters(JSON.parse(localStorage.getItem(key) ?? "null"), scope) })
    } catch { setStored({ key, filters: emptyDeskFilters }) }
  }, [key, scope])

  const setFilters = useCallback((value: DeskFilters) => {
    if (!key) return
    const clean = cleanDeskFilters(value, scope)
    setStored({ key, filters: clean })
    try {
      if (Object.values(clean).some(Boolean)) localStorage.setItem(key, JSON.stringify(clean))
      else localStorage.removeItem(key)
    } catch { /* filters still work if storage is unavailable */ }
  }, [key, scope])

  return { filters, setFilters }
}
