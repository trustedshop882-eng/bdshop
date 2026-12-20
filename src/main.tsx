import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const APP_SW_VERSION = 'v4';
const SW_VERSION_STORAGE_KEY = 'trusted_shop_sw_version';
const SW_LAST_RELOAD_KEY = 'trusted_shop_sw_last_reload_at';

function canTriggerReloadNow(): boolean {
  try {
    const last = Number(sessionStorage.getItem(SW_LAST_RELOAD_KEY) || '0');
    if (Date.now() - last < 10_000) return false;
    sessionStorage.setItem(SW_LAST_RELOAD_KEY, String(Date.now()));
    return true;
  } catch {
    return false;
  }
}

async function setupFreshServiceWorker(): Promise<void> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  let reloadedForLegacyPurge = false;

  try {
    const previousVersion = localStorage.getItem(SW_VERSION_STORAGE_KEY);
    const registrations = await navigator.serviceWorker.getRegistrations();
    const hadActiveController = Boolean(navigator.serviceWorker.controller);

    const hasVersionMismatch = previousVersion !== APP_SW_VERSION;
    const hasUnexpectedLegacyWorker = registrations.some((reg) => {
      const scriptUrl = reg.active?.scriptURL || reg.waiting?.scriptURL || reg.installing?.scriptURL || '';
      return Boolean(scriptUrl) && !scriptUrl.includes('/sw.js') && !scriptUrl.includes('dev-sw.js');
    });

    if (hasVersionMismatch || hasUnexpectedLegacyWorker) {
      if (registrations.length > 0) {
        await Promise.all(registrations.map((reg) => reg.unregister().catch(() => false)));
      }
      if ('caches' in window) {
        const cacheKeys = await caches.keys();
        await Promise.all(cacheKeys.map((key) => caches.delete(key).catch(() => false)));
      }
      localStorage.setItem(SW_VERSION_STORAGE_KEY, APP_SW_VERSION);

      if (hadActiveController && canTriggerReloadNow()) {
        reloadedForLegacyPurge = true;
        window.location.reload();
        return;
      }
    }
  } catch {
    // Ignore storage/serviceWorker access restrictions
  }

  if (reloadedForLegacyPurge) return;

  const hadInitialController = Boolean(navigator.serviceWorker.controller);
  let controllerReloadTriggered = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadInitialController || controllerReloadTriggered) return;
    if (!canTriggerReloadNow()) return;
    controllerReloadTriggered = true;
    window.location.reload();
  });

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      void updateSW(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      void registration.update();

      const checkForUpdate = () => {
        void registration.update();
      };
      window.addEventListener('focus', checkForUpdate);
      window.addEventListener('online', checkForUpdate);
      window.setInterval(checkForUpdate, 5 * 60 * 1000);
    },
  });
}

void setupFreshServiceWorker();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
