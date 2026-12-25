/** Register before hydration, because a native install prompt can arrive before React mounts. */
export const INSTALL_BOOTSTRAP = `(() => {
  if (window.__mahdarInstallBootstrap) return;
  window.__mahdarInstallBootstrap = true;
  window.__mahdarInstallPrompt = null;
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    window.__mahdarInstallPrompt = event;
    window.dispatchEvent(new Event('mahdar-install-ready'));
  });
  window.addEventListener('appinstalled', () => {
    window.__mahdarInstallPrompt = null;
    window.dispatchEvent(new Event('mahdar-install-ready'));
  });
})();`
