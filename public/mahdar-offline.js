const form = document.querySelector("form")
const result = document.querySelector("output")
const transfer = document.getElementById("transfer")
form.addEventListener("input", () => { transfer.hidden = true; result.textContent = "" })
form.addEventListener("submit", (event) => {
  event.preventDefault()
  const data = new FormData(form)
  const start = String(data.get("start"))
  const days = Number(data.get("days"))
  const stamp = Date.parse(start + "T00:00:00Z")
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== start || !Number.isInteger(days) || days < 1 || days > 3650) return
  const include = data.has("include")
  const due = new Date(stamp + (days - Number(include)) * 86400000).toISOString()
  if (!/^\d{4}-/.test(due)) { result.textContent = "التاريخ خارج النطاق."; return }
  result.textContent = "آخر يوم وفق المدخلات: " + due.slice(0, 10)
  transfer.href = "/dashboard/deadlines#" + new URLSearchParams({ start, days: String(days), include: include ? "1" : "0" })
  transfer.hidden = false
})
transfer.addEventListener("click", event => {
  if (!navigator.onLine) { event.preventDefault(); result.textContent += " · جرّب بعد ما يرجع الاتصال." }
})
