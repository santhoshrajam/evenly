/**
 * "Install Evenly" support. Chrome/Edge (Android, Windows, Mac) fire `beforeinstallprompt` once, early,
 * so it is captured here as soon as the app loads and kept until the person taps Install.
 */
let deferred = null;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());

export const isStandalone = () => {
  try {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  } catch (e) { return false; }
};

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferred = e;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    try { localStorage.setItem('evenly-installed', '1'); } catch (e) { /* ignore */ }
    emit();
  });
  if ('serviceWorker' in navigator && window.isSecureContext) {
    window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}); });
  }
}

export const canPrompt = () => !!deferred;
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

/** Shows the browser's own install dialog. Resolves to 'accepted', 'dismissed' or 'unavailable'. */
export async function promptInstall() {
  if (!deferred) return 'unavailable';
  const e = deferred;
  deferred = null;
  e.prompt();
  const choice = await e.userChoice.catch(() => ({ outcome: 'dismissed' }));
  emit();
  return choice.outcome;
}
