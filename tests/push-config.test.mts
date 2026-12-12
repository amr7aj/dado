import test from "node:test"
import assert from "node:assert/strict"
import { supportedPushEndpoint } from "../lib/push-config.ts"

test("accepts HTTPS endpoints on the supported browser push services", () => {
  for (const endpoint of [
    "https://fcm.googleapis.com/fcm/send/opaque",
    "https://updates.push.services.mozilla.com/wpush/v2/opaque",
    "https://web.push.apple.com/opaque",
    "https://wns2.notify.windows.com/opaque",
  ]) assert.equal(supportedPushEndpoint(endpoint), true)
})

test("rejects non-provider endpoints and unexpected URL components", () => {
  for (const endpoint of [
    "https://example.net/push",
    "https://fcm.googleapis.com.example.net/push",
    "https://fcm.googleapis.com:444/push",
    "https://fcm.googleapis.com/push#fragment",
    "https://user@fcm.googleapis.com/push",
    "http://fcm.googleapis.com/push",
    "https://fcm.googleapis.com/",
  ]) assert.equal(supportedPushEndpoint(endpoint), false)
})
