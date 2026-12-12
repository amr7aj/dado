import test from "node:test"
import assert from "node:assert/strict"
import { cleanDeskFilters, courtOptions, emptyDeskFilters, filterAppointments, filterCases, filterStorageKey, linkedCaseLookup } from "../lib/workspace-filters.ts"
import type { Appointment, Case } from "../lib/types.ts"

const first = { id:"5f59232c-04d8-4277-9c63-fa1e0f6eeaec", clientId:"a", name:"قضيّة استئناف", caseNumber:"12", court:"محكمة أ", nextSessionDate:"2026-12-20",type:"مدني",status:"نشطة" } as Case
const sameNumberOtherClient = { ...first, id:"d822a7e8-1775-49f6-af22-f69304bc3037", clientId:"b", court:"محكمة ب" }
const one = { id:"first", clientId:"a", caseNumber:"12", date:"2026-12-20",status:"scheduled",type:"court-session" } as Appointment
const explicit = { ...one,id:"linked",caseId:first.id }
const duplicate = { ...first,id:"bbb",court:"محكمة ج" }

test("court match requires an explicit case and matching client, or an unambiguous exact pair", () => {
  const ordinary = linkedCaseLookup([first, sameNumberOtherClient])
  assert.equal(ordinary(one)?.id, first.id)
  assert.equal(ordinary({ ...explicit,clientId:"b" }),undefined)
  assert.equal(ordinary({ ...explicit,caseId:"missing" }),undefined)
  const ambiguous = linkedCaseLookup([first, sameNumberOtherClient, duplicate])
  assert.equal(ambiguous(one),undefined)
  assert.equal(ambiguous(explicit)?.id,first.id)
  const rows = [one, explicit, {...one,id:"other",clientId:"b"}, {...one,id:"anonymous",caseNumber:undefined}]
  assert.deepEqual(filterAppointments(rows,{...emptyDeskFilters,court:first.id},[first,sameNumberOtherClient,duplicate]).map((row)=>row.id),["linked"])
})

test("case and appointment filters combine and use inclusive date bounds", () => {
  assert.deepEqual(filterCases([first, sameNumberOtherClient],{...emptyDeskFilters,status:"نشطة",court:first.id,from:"2026-12-20",to:"2026-12-20"},"قضية استئناف"),[first])
  assert.deepEqual(filterCases([first],{...emptyDeskFilters,from:"2026-12-21"},""),[])
  assert.deepEqual(filterAppointments([one],{...emptyDeskFilters,type:"consultation"},[first]),[])
  assert.equal(courtOptions([first, {...first,id:"lower-case"}]).length,1)
})

test("saved options are isolated per account and screen and discard text and invalid dates", () => {
  assert.notEqual(filterStorageKey("a","agenda"),filterStorageKey("b","agenda"))
  assert.notEqual(filterStorageKey("a","agenda"),filterStorageKey("a","cases"))
  assert.deepEqual(cleanDeskFilters({ status:"نشطة",court:"اسم محكمة",client:"اسم موكل",query:"اسم خاص",from:"2026-02-31" },"agenda"),emptyDeskFilters)
  assert.equal(cleanDeskFilters({ status:"نشطة",court:first.id,from:"2026-12-25",to:"2026-12-21" },"cases").to,"")
})
