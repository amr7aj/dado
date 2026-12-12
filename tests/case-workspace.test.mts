import test from "node:test"
import assert from "node:assert/strict"
import { parseMinor, minorInput } from "../lib/case-money.ts"
import { exactCaseAppointments, caseTimeline } from "../lib/case-timeline.ts"
import type { Appointment, Case } from "../lib/types.ts"

const caseRecord = { id:"case-a", clientId:"client-a", caseNumber:"12/2026", name:"اختبار", createdAt:"2026-12-01T10:00:00Z" } as Case
const appointment = (id: string, clientId = "client-a", caseNumber = "12/2026") =>
  ({id,clientId,caseNumber,date:"2026-12-18",time:"09:30",title:"جلسة",createdAt:"2026-12-01T10:00:00Z"}) as Appointment

test("money entry uses exact minor units and rejects excess precision and out-of-range values", () => {
  assert.equal(parseMinor("٢٥٫١٥"),2515)
  assert.equal(parseMinor("0.29"),29)
  assert.equal(parseMinor("1,1"),110)
  assert.equal(minorInput(29),"0.29")
  for (const invalid of ["-1","1.999","1e4","99999999999","", "1.2.3"]) assert.equal(parseMinor(invalid),null)
})

test("only unambiguous exact matching numbers and clients are attached without a foreign key", () => {
  const events=[appointment("good"),appointment("wrong-client","client-b"),appointment("near","client-a","12"),appointment("arabic-digits","client-a","١٢/٢٠٢٦")]
  assert.deepEqual(exactCaseAppointments(caseRecord,[caseRecord],events).map((item) => item.id),["good"])
  const duplicate={...caseRecord,id:"duplicate"}
  assert.equal(exactCaseAppointments(caseRecord,[caseRecord,duplicate],events).length,0)
  assert.deepEqual(exactCaseAppointments(caseRecord,[caseRecord,duplicate],[{...events[0],caseId:"case-a"} as Appointment]).map((item)=>item.id),["good"])
})

test("timeline contains only visible linked events in chronological order", () => {
  const result=caseTimeline(caseRecord,[caseRecord],[appointment("good"),appointment("orphan","other")],[],[],[])
  assert.deepEqual(result.map((event) => event.id),["agood","created"])
})
