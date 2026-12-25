import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const read = (path: string) => readFileSync(new URL('../' + path, import.meta.url))
const base = 'assets/brand/icons-v2/'

test('approved brand icon files match manifest, metadata, service worker and real dimensions', () => {
  const manifest = read('app/manifest.ts').toString()
  const layout = read('app/layout.tsx').toString()
  const sw = read('public/sw.js').toString()
  const src = read('public/assets/brand/Mahdar-04-Mark.svg').toString()
  assert.ok(read('public/' + base + 'favicon.svg').toString().includes(src.match(/<g[\s\S]*?<\/g>/)![0]))
  for (const [file, size, owner] of [
    ['app-192.png', 192, manifest], ['app-512.png', 512, manifest], ['maskable-512.png', 512, manifest],
    ['apple-180.png', 180, layout], ['favicon-32.png', 32, layout], ['notification-badge-96.png', 96, sw],
  ] as const) {
    assert.ok(owner.includes('/' + base + file), file)
    const png = read('public/' + base + file)
    assert.equal(png.subarray(1, 4).toString(), 'PNG')
    assert.equal(png.readUInt32BE(16), size)
    assert.equal(png.readUInt32BE(20), size)
  }
  assert.ok(sw.includes('icon: "/' + base + 'app-192.png"'))
  assert.ok(sw.includes('badge: "/' + base + 'notification-badge-96.png"'))
  assert.equal(read('public/apple-touch-icon.png').compare(read('public/' + base + 'apple-180.png')), 0)
  assert.equal(read('public/favicon.ico').readUInt16LE(2), 1)
})
