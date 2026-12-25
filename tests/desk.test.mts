import test from "node:test"
import assert from "node:assert/strict"
import { deskSummary } from "../lib/desk.ts"
import { feesCsv, financeRow, currencyTotals } from "../lib/finance.ts"
import { officeDate } from "../lib/deadlines.ts"
import { generateNotifications } from "../lib/notifications.ts"
import type { Case, Appointment, Task } from "../lib/types.ts"
import type { CaseLedger } from "../lib/finance.ts"

const task = (id: string, dueDate: string, extra = {}) => ({ id, dueDate, status: "pending", ...extra }) as Task
test("overdue and next deadline", () => {
  const d = deskSummary([], [task("old", "2026-12-20"), task("legal", "2026-12-28", { legalDeadline: {} })], new Date("2026-12-25T09:00:00Z"))
  assert.equal(d.overdue.length, 1)
  assert.equal(d.nextDeadline?.id, "legal")
  assert.equal(d.dueSoon.length, 1)
})
test("Damascus midnight is respected regardless of host timezone", () => {
  const now = new Date("2026-12-25T22:30:00Z")
  const a = (id: string,date: string,time: string) => ({id, date,time,type:"court-session",status:"scheduled",title:id,clientName:"test"}) as Appointment
  const appointments = [a("last","2026-12-25","23:59"),a("past","2026-12-26","00:15"),a("next","2026-12-26","02:00")]
  const result = deskSummary(appointments, [task("old","2026-12-25",{ legalDeadline:{} }), task("done","2026-12-25",{ status:"completed" })], now)
  assert.equal(officeDate(now),"2026-12-26")
  assert.equal(result.nextSession?.id,"next")
  assert.deepEqual(result.overdue.map(t=>t.id),["old"])
  assert.equal(result.nextDeadline,undefined)
  assert.equal(generateNotifications(appointments,now).find(n=>n.appointmentId==="last")?.type,"overdue")
})
const record = (id: string, name="قضية") => ({id,name,caseNumber:"10",clientName:"أحمد",fees:999,paidAmount:999}) as Case
const ledger = (id: string, currency: "USD"|"SYP", fee: number, paid: number): CaseLedger => ({
  billing:{case_id:id,currency,fee_minor:fee},
  payments:[{ id:id+"-payment",case_id:id,currency,amount_minor:paid,paid_on:"2026-12-25",method:"cash",note:"",created_at:"2026-12-25" }]
})
test("authoritative ledger replaces legacy money; currencies remain separate",()=>{
  const usd=financeRow(record("x"),ledger("x","USD",10000,2500))
  const syp=financeRow(record("y"),ledger("y","SYP",80000,1000))
  assert.equal(usd.paidMinor,2500)
  assert.equal(usd.feeMinor,10000)
  assert.match(feesCsv([syp]), /"SYP",800.00,10.00,790.00.*ليرة سورية جديدة \(ل\.س\.ج\)/)
  assert.deepEqual(currencyTotals([usd,syp]),[{currency:"SYP",feeMinor:80000,paidMinor:1000},{currency:"USD",feeMinor:10000,paidMinor:2500}])
  assert.match(feesCsv([usd]),/"USD",100.00,25.00,75.00/)
  assert.doesNotMatch(feesCsv([usd]),/999/)
})
test("missing and inconsistent ledgers cannot masquerade as zero",()=>{
  const missing=financeRow(record("x"),{billing:null,payments:[]})
  assert.equal(missing.feeMinor,null)
  assert.equal(missing.paidMinor,null)
  assert.deepEqual(currencyTotals([missing]),[])
  assert.match(feesCsv([missing]),/لم تضبط الأتعاب/)
  const bad=ledger("x","USD",10000,2500);bad.payments[0].currency="SYP"
  assert.throws(()=>financeRow(record("x"),bad))
})
test("CSV neutralizes formulas including whitespace and handles overpayment",()=>{
  const row=financeRow(record("x","  =1+1"),ledger("x","USD",100,200))
  assert.match(feesCsv([row]),/"'  =1\+1"/)
  assert.match(feesCsv([row]),/"USD",1.00,2.00,-1.00/)
})
