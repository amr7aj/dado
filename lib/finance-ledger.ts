import { readCaseBilling } from "./case-workspace"
import { financeRow, type FinanceRow } from "./finance"
import type { Case } from "./types"

/** Bounded workers, explicit error rather than exporting partial/zeroed figures. */
export async function readFinanceRows(cases: Case[], signal?: AbortSignal): Promise<FinanceRow[]> {
  const rows = new Array<FinanceRow>(cases.length)
  let index = 0
  await Promise.all(Array.from({ length: Math.min(4, cases.length) }, async () => {
    while (index < cases.length) {
      if (signal?.aborted) throw new Error("أُلغي التحميل")
      const i = index++
      const record = cases[i]
      rows[i] = financeRow(record, await readCaseBilling(record.id, signal))
    }
  }))
  return rows
}
