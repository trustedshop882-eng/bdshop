const CACHE_VERSION = 'v4';
const CACHE_NAME = `trusted-shop-network-first-${CACHE_VERSION}`;

interface SwExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void;
}

interface SwFetchEvent extends SwExtendableEvent {
  readonly request: Request;
  respondWith(response: Response | PromiseLike<Response>): void;
}

interface SwExtendableMessageEvent extends SwExtendableEvent {
  readonly data: { type?: string } | null;
}

interface SwScope {
  readonly location: Location;
  skipWaiting(): Promise<void>;
  clients: {
    claim(): Promise<void>;
  };
  addEventListener(type: 'install', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'activate', listener: (event: SwExtendableEvent) => void): void;
  addEventListener(type: 'fetch', listener: (event: SwFetchEvent) => void): void;
  addEventListener(type: 'message', listener: (event: SwExtendableMessageEvent) => void): void;
}

const sw = self as unknown as SwScope;

// Activate new service worker immediately without waiting for old tabs to close
sw.addEventListener('install', (event) => {
  event.waitUntil(sw.skipWaiting());
});

// Clean up every outdated cache (including legacy workbox-precache entries) and take control
sw.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheKeys = await caches.keys();
      await Promise.all(
        cacheKeys.map((key) => (key !== CACHE_NAME ? caches.delete(key) : Promise.resolve(false)))
      );
      await sw.clients.claim();
    })()
  );
});

sw.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    event.waitUntil(sw.skipWaiting());
  }
});

function shouldBypassCache(url: URL, request: Request): boolean {
  if (request.method !== 'GET') return true;
  if (url.origin !== sw.location.origin) return true;
  const pathname = url.pathname;
  if (
    pathname.startsWith('/api/') ||
    pathname.startsWith('/uploads/') ||
    pathname.startsWith('/@') ||
    pathname.startsWith('/src/') ||
    pathname.startsWith('/node_modules/') ||
    pathname === '/sw.js' ||
    pathname === '/dev-sw.js'
  ) {
    return true;
  }
  return false;
}

// Strict Network-First strategy: always fetch fresh files from network first, fallback to cache only offline
sw.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  if (shouldBypassCache(url, request)) {
    return;
  }

  const isNavigation =
    request.mode === 'navigate' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html') ||
    url.pathname === '/manifest.json';

  event.respondWith(
    (async () => {
      try {
        const networkResponse = isNavigation
          ? await fetch(url.href, {
              cache: 'no-cache',
              credentials: 'same-origin',
              redirect: 'follow',
            })
          : await fetch(request);

        if (networkResponse && networkResponse.ok && networkResponse.type === 'basic') {
          try {
            const responseClone = networkResponse.clone();
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, responseClone);
          } catch {
            // Ignore cache storage write failures (e.g. quota or private browsing)
          }
        }

        return networkResponse;
      } catch {
        const cached = await caches.match(request);
        if (cached) return cached;

        if (request.mode === 'navigate') {
          const fallbackHtml =
            (await caches.match('/index.html')) || (await caches.match('/'));
          if (fallbackHtml) return fallbackHtml;
        }

        return new Response('Offline — নেটওয়ার্ক সংযোগ পাওয়া যাচ্ছে না।', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        });
      }
    })()
  );
});

export {};
