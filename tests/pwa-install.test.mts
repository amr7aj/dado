import test from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { INSTALL_BOOTSTRAP } from '../lib/pwa-install.ts'

class FakeWindow extends EventTarget {
  __mahdarInstallPrompt: Event | null = null
}
test('native install event is retained before React mounts and cleared after install', () => {
  const window = new FakeWindow()
  let changes = 0
  window.addEventListener('mahdar-install-ready', () => { changes++ })
  runInNewContext(INSTALL_BOOTSTRAP, {window, Event})
  const early = new Event('beforeinstallprompt', {cancelable: true})
  window.dispatchEvent(early)
  assert.equal(early.defaultPrevented, true)
  assert.equal(window.__mahdarInstallPrompt, early)
  runInNewContext(INSTALL_BOOTSTRAP, {window, Event})
  assert.equal(window.__mahdarInstallPrompt, early)
  window.dispatchEvent(new Event('appinstalled'))
  assert.equal(window.__mahdarInstallPrompt, null)
  assert.equal(changes, 2)
})
