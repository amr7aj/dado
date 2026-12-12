import test from "node:test"
import assert from "node:assert/strict"
import { makeDemoPassword, verifyDemoPassword } from "../lib/demo-password.ts"

test("local demo passwords use separate salts and reject a wrong password", async () => {
  const pass = "Demo-password!123"
  const first = await makeDemoPassword(pass)
  const second = await makeDemoPassword(pass)
  assert.notEqual(first.salt, second.salt)
  assert.notEqual(first.digest, second.digest)
  assert.equal(await verifyDemoPassword(pass, first), true)
  assert.equal(await verifyDemoPassword("not-it", first), false)
})
