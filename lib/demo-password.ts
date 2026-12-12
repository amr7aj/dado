// Keeps passwords out of plain text. This is not server authentication.
export interface DemoPassword {
  salt: string
  digest: string
}

const bytesToHex = (bytes: Uint8Array) =>
  Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("")

async function derive(password: string, salt: string) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"])
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", iterations: 600_000, salt: encoder.encode(salt) },
    key,
    256,
  )
  return bytesToHex(new Uint8Array(bits))
}

export async function makeDemoPassword(password: string): Promise<DemoPassword> {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)))
  return { salt, digest: await derive(password, salt) }
}

export async function verifyDemoPassword(password: string, stored: DemoPassword) {
  return (await derive(password, stored.salt)) === stored.digest
}
