import { DEFAULT_GOOGLE_SCRIPT_URL, MAX_HIGHLIGHTED_PRODUCTS } from '../constants';
import {
  AnalyticsSummary,
  CustomerProfile,
  DailySoldItemSummary,
  FraudBlacklistEntry,
  Order,
  PathaoConfigAdminView,
  Product,
  ProductReview,
  ProductVariantGroup,
  PublicTrackedOrder,
  StoreSettings,
  SubCategoriesMap,
  VariantPreset,
  Voucher,
  WeightSlab,
} from '../types';

export function escHtml(v: unknown): string {
  return String(v ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c)
  );
}

export function toEnDigits(str: string): string {
  return String(str || '').replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
}

export function localISO(d: Date): string {
  return (
    d.getFullYear() +
    '-' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(d.getDate()).padStart(2, '0')
  );
}

export function orderDateKey(o: Pick<Order, 'dateISO' | 'timestamp'>): string {
  if (o.dateISO) return o.dateISO;
  if (o.timestamp) return localISO(new Date(o.timestamp));
  return '';
}

const ORDER_SOUND_STORAGE_KEY = 'trusted_shop_sound_enabled';

let sharedAudioCtx: AudioContext | null = null;

function getSharedAudioContext(): AudioContext | null {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => undefined);
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

export function isOrderSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(ORDER_SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw !== 'false' && raw !== '0';
  } catch {
    return true;
  }
}

export function setOrderSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(ORDER_SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function playNewOrderChime(force = false): void {
  if (!force && !isOrderSoundEnabled()) return;
  try {
    const ac = getSharedAudioContext();
    if (!ac) return;
    const now = ac.currentTime;
    // Pleasant 3-note retail notification chime (C5 -> E5 -> G5 bell envelope)
    const notes = [
      { freq: 587.33, start: 0, dur: 0.22, gain: 0.16 },
      { freq: 880.0, start: 0.14, dur: 0.28, gain: 0.18 },
      { freq: 1174.66, start: 0.28, dur: 0.45, gain: 0.14 },
    ];
    for (const n of notes) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, now + n.start);
      g.gain.setValueAtTime(0.0001, now + n.start);
      g.gain.exponentialRampToValueAtTime(n.gain, now + n.start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + n.start + n.dur);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now + n.start);
      osc.stop(now + n.start + n.dur + 0.02);
    }
  } catch {
    // Browser may block AudioContext without user gesture
  }
}

export function beep(): void {
  playNewOrderChime(false);
}

export async function sha256(str: string): Promise<string> {
  const buf = new TextEncoder().encode(str);
  const hashBuffer = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function toList<T>(v: unknown): T[] {
  if (!v) return [];
  if (Array.isArray(v)) return v.filter(Boolean) as T[];
  if (typeof v === 'object') return Object.values(v as Record<string, T>).filter(Boolean);
  return [];
}

// =========================================================================
// Backend API helpers (Express + persistent server store)
// =========================================================================
export interface StoreBootstrapResponse {
  ok: boolean;
  settings: StoreSettings;
  products: Product[];
  vouchers: Voucher[];
  categories: string[];
  subCategories: SubCategoriesMap;
  variantPresets?: VariantPreset[];
  reviews?: ProductReview[];
}

export async function apiGetStore(): Promise<StoreBootstrapResponse | null> {
  try {
    const res = await fetch('/api/store', { cache: 'no-store' });
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) return null;
    const data = (await res.json()) as StoreBootstrapResponse;
    return data?.ok ? data : null;
  } catch {
    return null;
  }
}

export async function apiAdminLogin(
  password: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!res.headers.get('content-type')?.includes('application/json')) {
      return { ok: false, error: 'SERVER_ERROR' };
    }
    const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
    if (!res.ok || !data.ok || !data.token) {
      return { ok: false, error: data.error || 'LOGIN_FAILED' };
    }
    return { ok: true, token: data.token };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiChangeAdminPassword(
  currentPw: string,
  newPw: string,
  token: string
): Promise<{ ok: boolean; token?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPw, newPw }),
    });
    const data = (await res.json()) as { ok?: boolean; token?: string; error?: string };
    return {
      ok: Boolean(res.ok && data.ok),
      token: data.token,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiSaveProduct(
  product: Product,
  isEdit: boolean,
  token: string
): Promise<{ ok: boolean; product?: Product; products?: Product[] }> {
  try {
    const endpoint = isEdit ? `/api/products/${product.id}` : '/api/products';
    const res = await fetch(endpoint, {
      method: isEdit ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(product),
    });
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
      return { ok: false };
    }
    const data = (await res.json()) as { ok?: boolean; product?: Product; products?: Product[] };
    return {
      ok: Boolean(data.ok && Array.isArray(data.products)),
      product: data.product,
      products: data.products,
    };
  } catch {
    return { ok: false };
  }
}

export async function apiDeleteProduct(
  id: number,
  token: string
): Promise<{ ok: boolean; products?: Product[] }> {
  try {
    const res = await fetch(`/api/products/${id}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { ok?: boolean; products?: Product[] };
    return { ok: Boolean(data.ok), products: data.products };
  } catch {
    return { ok: false };
  }
}

export async function apiSaveConfig(
  key: 'settings' | 'vouchers' | 'categories' | 'subCategories' | 'variantPresets',
  value: unknown,
  token: string
): Promise<boolean> {
  try {
    const res = await fetch(`/api/config/${key}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ value }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function apiRenameCategory(
  oldName: string,
  newName: string,
  token: string
): Promise<{
  ok: boolean;
  categories?: string[];
  subCategories?: SubCategoriesMap;
  products?: Product[];
}> {
  try {
    const res = await fetch('/api/categories/rename', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ oldName, newName }),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      ok?: boolean;
      categories?: string[];
      subCategories?: SubCategoriesMap;
      products?: Product[];
    };
    return {
      ok: Boolean(data.ok),
      categories: data.categories,
      subCategories: data.subCategories,
      products: data.products,
    };
  } catch {
    return { ok: false };
  }
}

export async function apiGetOrders(token: string): Promise<Order[] | null> {
  try {
    const res = await fetch('/api/orders', {
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; orders?: Order[] };
    return data.ok && Array.isArray(data.orders) ? data.orders : null;
  } catch {
    return null;
  }
}

export async function apiCreateOrder(
  order: Order
): Promise<{
  ok: boolean;
  emailSent: boolean;
  emailReason?: string;
  error?: string;
  message?: string;
  order?: Order;
}> {
  try {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(order),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      message?: string;
      order?: Order;
      emailNotification?: { sent?: boolean; reason?: string };
    };
    if (!res.ok) {
      return {
        ok: false,
        emailSent: false,
        error: data.error,
        message: data.message,
      };
    }
    return {
      ok: Boolean(data.ok),
      emailSent: Boolean(data.emailNotification?.sent),
      emailReason: data.emailNotification?.reason,
      order: data.order,
    };
  } catch {
    return { ok: false, emailSent: false };
  }
}

export interface EmailServerStatusResponse {
  ok: boolean;
  configured: boolean;
  gmailUser?: string;
  gmailUserMasked: string;
  hasGmailUser?: boolean;
  invalidGmailUser?: boolean;
  recipientEmail: string;
  hasAppPassword: boolean;
  source?: 'database' | 'env' | 'none';
}

export async function apiGetEmailStatus(token: string): Promise<EmailServerStatusResponse | null> {
  try {
    const res = await fetch('/api/admin/email-status', {
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as EmailServerStatusResponse;
  } catch {
    return null;
  }
}

export async function apiSaveEmailConfig(
  token: string,
  payload: { gmailUser?: string; gmailAppPassword?: string; orderEmail?: string }
): Promise<{ ok: boolean; status?: EmailServerStatusResponse; error?: string }> {
  try {
    const res = await fetch('/api/admin/email-config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as EmailServerStatusResponse & { error?: string };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'SAVE_FAILED' };
    }
    return { ok: true, status: data };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiSendTestEmail(
  token: string,
  orderEmail?: string
): Promise<{ ok: boolean; sentTo?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin/test-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ orderEmail: (orderEmail || '').trim() }),
    });
    const data = (await res.json()) as { ok?: boolean; sentTo?: string; error?: string };
    return {
      ok: Boolean(res.ok && data.ok),
      sentTo: data.sentTo,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiDeleteOrder(orderId: string, token: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'DELETE',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    return res.ok;
  } catch {
    return false;
  }
}

// =========================================================================
// Google Apps Script background notification & Sheet sync
// =========================================================================
export function getActiveScriptUrl(settings: StoreSettings): string {
  const u = (settings.googleScriptUrl || '').trim();
  if (u.startsWith('http')) return u;
  return DEFAULT_GOOGLE_SCRIPT_URL.startsWith('http') ? DEFAULT_GOOGLE_SCRIPT_URL : '';
}

export async function sendToGoogleScript(order: Order, settings: StoreSettings): Promise<boolean> {
  const url = getActiveScriptUrl(settings);
  if (!url) return false;
  const payload = {
    ...order,
    items: (order.items || []).map((i) => ({
      ...i,
      title: i.variantSummary ? `${i.title} (${i.variantSummary})` : i.title,
    })),
    adminWhatsapp: String(settings.waNumber || '').replace(/\D/g, ''),
    adminEmail: String(settings.orderEmail || 'trustedstore882@gmail.com').trim(),
  };
  try {
    const res = await fetch('/api/google-script/proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: payload, scriptUrl: url }),
    });
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

// =========================================================================
// Automatic HTML5 Canvas Image Compression (Admin <= 180 KB, Reviews <= 120 KB)
// =========================================================================
export const MAX_IMAGE_BYTES = 200 * 1024; // 200 KB

export function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('FILE_READ_FAILED'));
    reader.onload = () => resolve(String(reader.result || ''));
    reader.readAsDataURL(file);
  });
}

function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.ceil((base64.length * 3) / 4);
}

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('IMAGE_LOAD_FAILED'));
    img.src = src;
  });
}

export async function compressImageClient(
  file: File,
  options?: { maxDimension?: number; maxBytes?: number; initialQuality?: number }
): Promise<{ dataUrl: string; sizeKB: number }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('INVALID_IMAGE_TYPE');
  }
  const maxDim = options?.maxDimension ?? 1000;
  const maxBytes = options?.maxBytes ?? 180 * 1024;
  const startQuality = options?.initialQuality ?? 0.85;

  const originalDataUrl = await readFileAsDataURL(file);
  if (typeof document === 'undefined') {
    return { dataUrl: originalDataUrl, sizeKB: Math.max(1, Math.round(file.size / 1024)) };
  }

  let img: HTMLImageElement;
  try {
    img = await loadHtmlImage(originalDataUrl);
  } catch {
    if (file.size <= maxBytes) {
      return { dataUrl: originalDataUrl, sizeKB: Math.max(1, Math.round(file.size / 1024)) };
    }
    throw new Error(`ORIGINAL_TOO_LARGE:${Math.ceil(file.size / 1024)}`);
  }

  let targetW = img.naturalWidth || img.width || 800;
  let targetH = img.naturalHeight || img.height || 800;
  if (targetW > maxDim || targetH > maxDim) {
    const ratio = Math.min(maxDim / targetW, maxDim / targetH);
    targetW = Math.max(1, Math.round(targetW * ratio));
    targetH = Math.max(1, Math.round(targetH * ratio));
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: originalDataUrl, sizeKB: Math.max(1, Math.round(file.size / 1024)) };
  }

  const renderAt = (w: number, h: number, mime: string, q: number): string => {
    canvas.width = w;
    canvas.height = h;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return canvas.toDataURL(mime, q);
  };

  let bestUrl = renderAt(targetW, targetH, 'image/webp', startQuality);
  if (!bestUrl.startsWith('data:image/webp')) {
    bestUrl = renderAt(targetW, targetH, 'image/jpeg', startQuality);
  }
  const preferredMime = bestUrl.startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg';

  const qualitySteps = [startQuality, 0.75, 0.65, 0.55, 0.45, 0.35];
  for (const q of qualitySteps) {
    const candidate = renderAt(targetW, targetH, preferredMime, q);
    bestUrl = candidate;
    if (estimateDataUrlBytes(candidate) <= maxBytes) {
      return { dataUrl: candidate, sizeKB: Math.max(1, Math.round(estimateDataUrlBytes(candidate) / 1024)) };
    }
  }

  // If still above maxBytes, progressively shrink dimensions down
  let curW = targetW;
  let curH = targetH;
  for (let pass = 0; pass < 4; pass += 1) {
    curW = Math.max(240, Math.round(curW * 0.78));
    curH = Math.max(240, Math.round(curH * 0.78));
    const candidate = renderAt(curW, curH, 'image/jpeg', 0.68);
    bestUrl = candidate;
    if (estimateDataUrlBytes(candidate) <= maxBytes) {
      return { dataUrl: candidate, sizeKB: Math.max(1, Math.round(estimateDataUrlBytes(candidate) / 1024)) };
    }
  }

  return { dataUrl: bestUrl, sizeKB: Math.max(1, Math.round(estimateDataUrlBytes(bestUrl) / 1024)) };
}

export async function readImageUnder200KB(
  file: File,
  maxBytes = 180 * 1024,
  maxDimension = 1200
): Promise<{ dataUrl: string; sizeKB: number }> {
  return compressImageClient(file, { maxBytes, maxDimension, initialQuality: 0.86 });
}

export async function uploadProductImageUnder200KB(
  file: File,
  _adminToken?: string
): Promise<{ url: string; sizeKB: number }> {
  const { dataUrl, sizeKB } = await compressImageClient(file, {
    maxBytes: 175 * 1024,
    maxDimension: 1000,
    initialQuality: 0.84,
  });
  return { url: dataUrl, sizeKB };
}

export function normalizeImageUrlInput(raw: string): string {
  let s = String(raw || '').trim();
  if (!s) return '';

  // Extract URL from HTML <img src="..."> or Markdown ![](url)
  const srcMatch = s.match(/src=["']([^"']+)["']/i);
  if (srcMatch?.[1]) {
    s = srcMatch[1].trim();
  } else {
    const mdMatch = s.match(/!\[[^\]]*\]\(([^)]+)\)/);
    if (mdMatch?.[1]) {
      s = mdMatch[1].trim();
    }
  }

  s = s.replace(/^["'`(<]+|[>"'`),;]+$/g, '').trim();
  if (!s) return '';

  if (s.startsWith('//')) {
    s = `https:${s}`;
  } else if (/^res\.cloudinary\.com\//i.test(s)) {
    s = `https://${s}`;
  } else if (/^http:\/\/res\.cloudinary\.com\//i.test(s)) {
    s = s.replace(/^http:\/\//i, 'https://');
  }

  return s;
}

export function isValidHttpImageUrl(raw: string): boolean {
  const normalized = normalizeImageUrlInput(raw);
  if (!normalized) return false;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function parseImageUrlsInput(raw: string): { valid: string[]; invalid: string[] } {
  const tokens = String(raw || '')
    .split(/[\s,\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const valid: string[] = [];
  const invalid: string[] = [];
  for (const token of tokens) {
    const normalized = normalizeImageUrlInput(token);
    if (normalized && isValidHttpImageUrl(normalized)) {
      if (!valid.includes(normalized)) valid.push(normalized);
    } else {
      invalid.push(token);
    }
  }
  return { valid, invalid };
}

export interface CategoryColorScheme {
  inactive: string;
  active: string;
  badge: string;
}

const CATEGORY_COLOR_PALETTE: CategoryColorScheme[] = [
  {
    inactive: 'border-emerald-600 bg-emerald-600 text-white shadow-xs hover:bg-emerald-700',
    active: 'border-emerald-900 bg-emerald-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  },
  {
    inactive: 'border-blue-600 bg-blue-600 text-white shadow-xs hover:bg-blue-700',
    active: 'border-blue-900 bg-blue-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-blue-100 text-blue-900 border-blue-300',
  },
  {
    inactive: 'border-rose-600 bg-rose-600 text-white shadow-xs hover:bg-rose-700',
    active: 'border-rose-900 bg-rose-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-rose-100 text-rose-900 border-rose-300',
  },
  {
    inactive: 'border-amber-500 bg-amber-500 text-slate-950 shadow-xs hover:bg-amber-600',
    active: 'border-amber-700 bg-amber-600 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-amber-100 text-amber-950 border-amber-300',
  },
  {
    inactive: 'border-violet-600 bg-violet-600 text-white shadow-xs hover:bg-violet-700',
    active: 'border-violet-900 bg-violet-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-violet-100 text-violet-900 border-violet-300',
  },
  {
    inactive: 'border-cyan-600 bg-cyan-600 text-white shadow-xs hover:bg-cyan-700',
    active: 'border-cyan-900 bg-cyan-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-cyan-100 text-cyan-900 border-cyan-300',
  },
  {
    inactive: 'border-orange-600 bg-orange-600 text-white shadow-xs hover:bg-orange-700',
    active: 'border-orange-900 bg-orange-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-orange-100 text-orange-900 border-orange-300',
  },
  {
    inactive: 'border-indigo-600 bg-indigo-600 text-white shadow-xs hover:bg-indigo-700',
    active: 'border-indigo-900 bg-indigo-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-indigo-100 text-indigo-900 border-indigo-300',
  },
  {
    inactive: 'border-teal-600 bg-teal-600 text-white shadow-xs hover:bg-teal-700',
    active: 'border-teal-900 bg-teal-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-teal-100 text-teal-900 border-teal-300',
  },
  {
    inactive: 'border-fuchsia-600 bg-fuchsia-600 text-white shadow-xs hover:bg-fuchsia-700',
    active: 'border-fuchsia-900 bg-fuchsia-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300',
  },
  {
    inactive: 'border-lime-600 bg-lime-600 text-white shadow-xs hover:bg-lime-700',
    active: 'border-lime-900 bg-lime-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-lime-100 text-lime-950 border-lime-300',
  },
  {
    inactive: 'border-sky-600 bg-sky-600 text-white shadow-xs hover:bg-sky-700',
    active: 'border-sky-900 bg-sky-700 text-white shadow-md ring-2 ring-slate-900 ring-offset-1',
    badge: 'bg-sky-100 text-sky-900 border-sky-300',
  },
];

export function getCategoryColorScheme(index: number): CategoryColorScheme {
  const safeIndex = Math.abs(index) % CATEGORY_COLOR_PALETTE.length;
  return CATEGORY_COLOR_PALETTE[safeIndex];
}

export function getCategoryColorByName(name: string, categories: string[]): CategoryColorScheme {
  const idx = categories.indexOf(name);
  if (idx >= 0) return getCategoryColorScheme(idx);
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return getCategoryColorScheme(hash);
}

export function resolveSiteUrl(settings: StoreSettings): string {
  const u = (settings.siteUrl || '').trim();
  if (u && u !== 'https://workers.dev') return u;
  return typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null'
    ? window.location.origin
    : '';
}

export function formatVariantSummary(
  variants: ProductVariantGroup[] | undefined,
  selected: Record<string, string>
): string {
  if (!variants || variants.length === 0) return '';
  const parts: string[] = [];
  for (const g of variants) {
    const chosen = selected[g.name];
    if (chosen) parts.push(`${g.name}: ${chosen}`);
  }
  return parts.join(', ');
}

export function sanitizeHttpUrl(raw: unknown): string {
  const s = String(raw || '').trim();
  if (!s) return '';
  try {
    const candidate = /^https?:\/\//i.test(s) ? s : `https://${s}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function formatCountdownDHMS(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [days, hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

export function getProductPricing(
  product: Pick<
    Product,
    | 'price'
    | 'salePrice'
    | 'discountPercent'
    | 'discountDurationDays'
    | 'discountDurationHours'
    | 'discountExpiresAt'
    | 'timedDiscountEnabled'
  >,
  nowMs: number = Date.now()
): {
  basePrice: number;
  effectivePrice: number;
  hasDiscount: boolean;
  discountPercent: number;
  discountExpired: boolean;
  isTimedActive: boolean;
  remainingMs: number;
  remainingDays: number;
  expiresAt?: number;
} {
  const basePrice = Math.max(0, Number(product.price) || 0);
  const pct = Number(product.discountPercent);
  const sale = Number(product.salePrice);
  const expiresAt =
    typeof product.discountExpiresAt === 'number' && Number.isFinite(product.discountExpiresAt) && product.discountExpiresAt > 0
      ? product.discountExpiresAt
      : undefined;

  const isTimedExplicitlyOff = product.timedDiscountEnabled === false;
  const hasSale = Number.isFinite(sale) && sale > 0 && sale < basePrice;
  const hasPct = Number.isFinite(pct) && pct > 0 && pct < 100;

  // Check expiration whenever an expiration timestamp is attached (unless explicitly disabled)
  if (!isTimedExplicitlyOff && expiresAt && nowMs >= expiresAt) {
    return {
      basePrice,
      effectivePrice: basePrice,
      hasDiscount: false,
      discountPercent: 0,
      discountExpired: true,
      isTimedActive: false,
      remainingMs: 0,
      remainingDays: 0,
      expiresAt,
    };
  }

  // Prefer explicit salePrice when timedDiscountEnabled or when pct isn't set
  if (hasSale && (product.timedDiscountEnabled === true || !hasPct)) {
    const effectivePrice = Math.max(0, Math.round(sale));
    const derivedPct =
      basePrice > 0 ? Math.max(1, Math.round(((basePrice - effectivePrice) / basePrice) * 100)) : 0;
    const isTimedActive = Boolean(!isTimedExplicitlyOff && expiresAt && expiresAt > nowMs);
    const remainingMs = isTimedActive && expiresAt ? Math.max(0, expiresAt - nowMs) : 0;
    const remainingDays = remainingMs > 0 ? Math.ceil(remainingMs / 86400000) : 0;
    return {
      basePrice,
      effectivePrice,
      hasDiscount: effectivePrice < basePrice,
      discountPercent: derivedPct,
      discountExpired: false,
      isTimedActive,
      remainingMs,
      remainingDays,
      expiresAt: isTimedActive ? expiresAt : undefined,
    };
  }

  if (hasPct) {
    const effectivePrice = Math.max(0, Math.round(basePrice * (1 - pct / 100)));
    const isTimedActive = Boolean(!isTimedExplicitlyOff && expiresAt && expiresAt > nowMs);
    const remainingMs = isTimedActive && expiresAt ? Math.max(0, expiresAt - nowMs) : 0;
    const remainingDays = remainingMs > 0 ? Math.ceil(remainingMs / 86400000) : 0;
    return {
      basePrice,
      effectivePrice,
      hasDiscount: effectivePrice < basePrice,
      discountPercent: Math.round(pct),
      discountExpired: false,
      isTimedActive,
      remainingMs,
      remainingDays,
      expiresAt: isTimedActive ? expiresAt : undefined,
    };
  }

  return {
    basePrice,
    effectivePrice: basePrice,
    hasDiscount: false,
    discountPercent: 0,
    discountExpired: false,
    isTimedActive: false,
    remainingMs: 0,
    remainingDays: 0,
  };
}

export function resolveProductVariantPrice(
  product: Pick<
    Product,
    | 'price'
    | 'salePrice'
    | 'discountPercent'
    | 'discountDurationDays'
    | 'discountDurationHours'
    | 'discountExpiresAt'
    | 'timedDiscountEnabled'
    | 'variants'
  >,
  selected: Record<string, string>
): number {
  const { effectivePrice, hasDiscount, discountPercent } = getProductPricing(product);
  if (!product.variants || product.variants.length === 0) return effectivePrice;
  for (const g of product.variants) {
    const chosenLabel = selected[g.name];
    if (!chosenLabel) continue;
    const opt = g.options.find((o) => o.label === chosenLabel);
    if (opt && typeof opt.price === 'number' && opt.price > 0) {
      if (hasDiscount && discountPercent > 0) {
        return Math.max(0, Math.round(opt.price * (1 - discountPercent / 100)));
      }
      return opt.price;
    }
  }
  return effectivePrice;
}

const COLOR_SWATCH_MAP: { keywords: string[]; hex: string }[] = [
  { keywords: ['লাল', 'red', 'crimson'], hex: '#EF4444' },
  { keywords: ['কালো', 'কালা', 'black'], hex: '#111827' },
  { keywords: ['সাদা', 'white'], hex: '#FFFFFF' },
  { keywords: ['নীল', 'blue'], hex: '#2563EB' },
  { keywords: ['আকাশি', 'sky', 'cyan'], hex: '#38BDF8' },
  { keywords: ['নেভি', 'navy'], hex: '#1E3A8A' },
  { keywords: ['সবুজ', 'green'], hex: '#16A34A' },
  { keywords: ['হলুদ', 'yellow'], hex: '#FACC15' },
  { keywords: ['কমলা', 'orange'], hex: '#F97316' },
  { keywords: ['গোলাপি', 'গোলাপী', 'pink'], hex: '#EC4899' },
  { keywords: ['বেগুনি', 'বেগুনী', 'purple', 'violet'], hex: '#7C3AED' },
  { keywords: ['বাদামী', 'বাদামি', 'brown', 'coffee'], hex: '#78350F' },
  { keywords: ['ধূসর', 'ছাই', 'grey', 'gray', 'ash'], hex: '#6B7280' },
  { keywords: ['মেরুন', 'maroon'], hex: '#881337' },
  { keywords: ['সোনালী', 'সোনালি', 'gold', 'golden'], hex: '#D97706' },
  { keywords: ['রূপালী', 'রুপালি', 'silver'], hex: '#CBD5E1' },
];

export function getVariantColorHex(label: string): string | null {
  const lower = String(label || '').trim().toLowerCase();
  if (!lower) return null;
  for (const entry of COLOR_SWATCH_MAP) {
    if (entry.keywords.some((k) => lower === k || lower.includes(k))) {
      return entry.hex;
    }
  }
  return null;
}

export function summarizeSoldItems(orders: Order[]): {
  items: DailySoldItemSummary[];
  totalQty: number;
  totalAmount: number;
} {
  const map = new Map<string, DailySoldItemSummary>();
  let totalQty = 0;
  let totalAmount = 0;

  for (const order of orders) {
    for (const item of order.items || []) {
      const title = String(item.title || '').trim() || 'পণ্য';
      const variantSummary = item.variantSummary ? String(item.variantSummary).trim() : '';
      const key = variantSummary ? `${title}::${variantSummary}` : title;
      const qty = Math.max(0, Number(item.qty) || 0);
      const lineTotal = (Number(item.price) || 0) * qty;

      totalQty += qty;
      totalAmount += lineTotal;

      const existing = map.get(key);
      if (existing) {
        existing.qty += qty;
        existing.totalAmount += lineTotal;
      } else {
        map.set(key, {
          key,
          title,
          variantSummary: variantSummary || undefined,
          qty,
          totalAmount: lineTotal,
        });
      }
    }
  }

  const items = Array.from(map.values()).sort(
    (a, b) => b.qty - a.qty || b.totalAmount - a.totalAmount
  );

  return { items, totalQty, totalAmount };
}

export function normalizeWhatsAppNumber(rawNumber: string): string {
  let digits = toEnDigits(String(rawNumber || '')).replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 11) {
    digits = `88${digits}`;
  }
  return digits;
}

export function buildOrderWhatsAppMessage(order: Order, settings: StoreSettings): string {
  const shopName = settings.shopName || 'Trusted Shop';
  const itemLines = (order.items || []).map((item, idx) => {
    const label = item.variantSummary ? `${item.title} (${item.variantSummary})` : item.title;
    const lineTotal = (Number(item.price) || 0) * (Number(item.qty) || 1);
    return `${idx + 1}. ${label} × ${item.qty} = ৳ ${lineTotal}`;
  });

  const paymentLine = `পেমেন্ট মাধ্যম: ${formatCleanPaymentText(order, 'bn')}`;

  const lines: string[] = [
    `নতুন অর্ডার — ${shopName}`,
    `অর্ডার আইডি: ${order.orderId}`,
    `তারিখ: ${order.date}`,
    '',
    `ক্রেতার নাম: ${order.customerName}`,
    `মোবাইল: ${order.phone}`,
    ...(order.email ? [`ইমেইল / অন্যান্য ঠিকানা: ${order.email}`] : []),
    `ডেলিভারি ঠিকানা: ${order.address}`,
    '',
    'অর্ডারকৃত পণ্যসমূহ:',
    ...itemLines,
    '',
    `উপমোট: ৳ ${order.subtotal}`,
  ];

  if (order.voucherDiscount && order.voucherDiscount > 0) {
    const voucherNote = order.voucherCode ? ` (${order.voucherCode})` : '';
    lines.push(`ভাউচার ডিসকাউন্ট${voucherNote}: - ৳ ${order.voucherDiscount}`);
  }
  if (order.socialFollowDiscount && order.socialFollowDiscount > 0) {
    const pctNote = order.socialFollowDiscountPercent ? ` (${order.socialFollowDiscountPercent}%)` : '';
    lines.push(`সোশ্যাল ফলো ডিসকাউন্ট${pctNote}: - ৳ ${order.socialFollowDiscount}`);
  }
  if (
    order.discount > 0 &&
    !(order.voucherDiscount && order.voucherDiscount > 0) &&
    !(order.socialFollowDiscount && order.socialFollowDiscount > 0)
  ) {
    const voucherNote = order.voucherCode ? ` (${order.voucherCode})` : '';
    lines.push(`ডিসকাউন্ট${voucherNote}: - ৳ ${order.discount}`);
  }

  const deliveryDesc = order.deliveryLabel || order.deliveryMethod;
  lines.push(`ডেলিভারি (${deliveryDesc}): ৳ ${order.deliveryCharge}`);
  lines.push(`সর্বমোট বিল: ৳ ${order.total}`);
  lines.push(paymentLine);

  return lines.join('\n');
}

export function buildOrderWhatsAppUrl(order: Order, settings: StoreSettings): string {
  const waDigits = normalizeWhatsAppNumber(settings.waNumber);
  if (!waDigits) return '';
  const text = buildOrderWhatsAppMessage(order, settings);
  return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
}

export function normalizeHighlightedProductIds(
  raw: unknown,
  max: number = MAX_HIGHLIGHTED_PRODUCTS
): number[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const item of raw) {
    const id = Math.trunc(Number(item));
    if (!Number.isFinite(id) || id <= 0 || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
    if (out.length >= max) break;
  }
  return out;
}

export function normalizeBdPhone(rawPhone: unknown): string {
  let digits = toEnDigits(String(rawPhone || '')).replace(/\D/g, '');
  if (digits.startsWith('880') && digits.length >= 13) {
    digits = digits.slice(2);
  } else if (digits.startsWith('88') && digits.length === 13) {
    digits = digits.slice(2);
  } else if (digits.length === 10 && digits.startsWith('1')) {
    digits = `0${digits}`;
  }
  return digits;
}

export function normalizeCustomerIdentifier(rawVal: string): string {
  const trimmed = toEnDigits(String(rawVal || '')).trim();
  if (!trimmed) return '';
  if (trimmed.includes('@')) return trimmed.toLowerCase();
  const bdPhone = normalizeBdPhone(trimmed);
  return /^01\d{9}$/.test(bdPhone) ? bdPhone : trimmed.toLowerCase();
}

export function cleanOptionalField(value: unknown): string {
  const s = String(value ?? '').trim();
  if (!s || s === '-' || s === '—' || s === 'N/A' || s === 'null' || s === 'undefined') return '';
  return s;
}

export function formatCleanPaymentText(
  order: Pick<Order, 'paymentMethod' | 'senderNumber' | 'trxId'>,
  lang: 'en' | 'bn' = 'en'
): string {
  if (!order || order.paymentMethod === 'COD') {
    return lang === 'bn' ? 'ক্যাশ অন ডেলিভারি (COD)' : 'Cash on Delivery (COD)';
  }
  const sender = cleanOptionalField(order.senderNumber);
  const trx = cleanOptionalField(order.trxId);
  const parts: string[] = [order.paymentMethod];
  if (sender) parts.push(`${lang === 'bn' ? 'প্রেরক' : 'Sender'}: ${sender}`);
  if (trx) parts.push(`TrxID: ${trx}`);
  return parts.join(' • ');
}

export async function apiUpdateOrderMeta(
  orderId: string,
  patch: {
    status?: string;
    cancelReason?: string;
    cancelledBy?: string;
    pathaoConsignmentId?: string;
    pathaoStatus?: string;
    pathaoSentAt?: number;
  },
  token: string
): Promise<boolean> {
  if (!token || !orderId) return false;
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(patch),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function apiGetFraudSettings(token: string): Promise<{
  ok: boolean;
  apiUrl?: string;
  hasApiKey?: boolean;
  updatedAt?: number;
}> {
  if (!token) return { ok: false };
  try {
    const res = await fetch('/api/admin/fraud/settings', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { ok: false };
    return (await res.json()) as {
      ok: boolean;
      apiUrl?: string;
      hasApiKey?: boolean;
      updatedAt?: number;
    };
  } catch {
    return { ok: false };
  }
}

export async function apiSaveFraudSettings(
  payload: { apiUrl: string; apiKey?: string; clearApiKey?: boolean },
  token: string
): Promise<{
  ok: boolean;
  apiUrl?: string;
  hasApiKey?: boolean;
  updatedAt?: number;
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin/fraud/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return (await res.json()) as {
      ok: boolean;
      apiUrl?: string;
      hasApiKey?: boolean;
      updatedAt?: number;
      error?: string;
    };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiFraudLookup(
  phone: string,
  token: string
): Promise<{
  ok: boolean;
  result?: import('../types').FraudLookupResult;
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin/fraud/lookup', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ phone }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      result?: import('../types').FraudLookupResult;
      error?: string;
    };
    return { ok: Boolean(res.ok && data.ok), result: data.result, error: data.error };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export interface PathaoServerStatus {
  ok: boolean;
  configured: boolean;
  missingVars: string[];
  baseUrl: string;
  storeId: number | null;
}

export async function apiGetPathaoStatus(token: string): Promise<PathaoServerStatus | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/pathao/status', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    return (await res.json()) as PathaoServerStatus;
  } catch {
    return null;
  }
}

export async function apiSendOrderToPathao(
  order: Order,
  token: string
): Promise<{
  ok: boolean;
  consignmentId?: string;
  orderStatus?: string;
  sentAt?: number;
  error?: string;
}> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 65000);
  try {
    const res = await fetch('/api/pathao/create-order', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ order }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.headers.get('content-type')?.includes('application/json')) {
      return { ok: false, error: `সার্ভার থেকে অপ্রত্যাশিত উত্তর পাওয়া গেছে (HTTP ${res.status})।` };
    }
    const data = (await res.json()) as {
      ok?: boolean;
      consignmentId?: string;
      orderStatus?: string;
      sentAt?: number;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      consignmentId: data.consignmentId,
      orderStatus: data.orderStatus,
      sentAt: data.sentAt,
      error: data.error,
    };
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        ok: false,
        error: 'Pathao সার্ভার থেকে উত্তর আসতে সময় বেশি লাগছে (timeout)। অনুগ্রহ করে পুনরায় চেষ্টা করুন।',
      };
    }
    return { ok: false, error: 'Pathao সার্ভারে সংযোগ করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।' };
  }
}

export async function apiGetFraudBlacklist(token: string): Promise<FraudBlacklistEntry[] | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/admin/fraud-blacklist', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; entries?: FraudBlacklistEntry[] };
    return data.ok && Array.isArray(data.entries) ? data.entries : null;
  } catch {
    return null;
  }
}

export async function apiAddFraudBlacklist(
  identifier: string,
  note: string,
  token: string
): Promise<{ ok: boolean; entries?: FraudBlacklistEntry[]; error?: string }> {
  try {
    const res = await fetch('/api/admin/fraud-blacklist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ identifier, note }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      entries?: FraudBlacklistEntry[];
      error?: string;
    };
    return { ok: Boolean(res.ok && data.ok), entries: data.entries, error: data.error };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiRemoveFraudBlacklist(
  identifier: string,
  token: string
): Promise<{ ok: boolean; entries?: FraudBlacklistEntry[]; error?: string }> {
  try {
    const res = await fetch(
      `/api/admin/fraud-blacklist/${encodeURIComponent(identifier)}`,
      {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    const data = (await res.json()) as {
      ok?: boolean;
      entries?: FraudBlacklistEntry[];
      error?: string;
    };
    return { ok: Boolean(res.ok && data.ok), entries: data.entries, error: data.error };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiGetPathaoConfig(token: string): Promise<PathaoConfigAdminView | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/admin/pathao-config', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean } & PathaoConfigAdminView;
    return data.ok ? data : null;
  } catch {
    return null;
  }
}

export async function apiSavePathaoConfig(
  payload: {
    environment: 'production' | 'sandbox';
    clientId: string;
    clientSecret?: string;
    username: string;
    password?: string;
    storeId: string;
  },
  token: string
): Promise<{ ok: boolean; config?: PathaoConfigAdminView; error?: string }> {
  try {
    const res = await fetch('/api/admin/pathao-config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
    } & Partial<PathaoConfigAdminView>;
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'SAVE_FAILED' };
    }
    return { ok: true, config: data as PathaoConfigAdminView };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiTrackOrdersByPhone(phone: string): Promise<{
  ok: boolean;
  phone?: string;
  orders?: PublicTrackedOrder[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/orders/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      phone?: string;
      orders?: PublicTrackedOrder[];
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      phone: data.phone,
      orders: data.orders,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'সার্ভারে সংযোগ করা যায়নি। আবার চেষ্টা করুন।' };
  }
}

export function getOrCreateVisitorId(): string {
  try {
    const key = 'ts_visitor_id_v1';
    let id = localStorage.getItem(key);
    if (!id || id.length < 8) {
      id = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return `v_tmp_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export async function apiTrackVisit(pageView = true): Promise<void> {
  try {
    const visitorId = getOrCreateVisitorId();
    await fetch('/api/analytics/visit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId, pageView }),
    });
  } catch {
    // Ignore analytics errors gracefully
  }
}

export async function apiTrackProductView(productId: number): Promise<void> {
  if (!Number.isFinite(productId) || productId <= 0) return;
  try {
    await fetch('/api/analytics/product-view', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
  } catch {
    // Ignore analytics errors gracefully
  }
}

export async function apiCaptureLead(payload: {
  sessionId: string;
  name: string;
  phone: string;
  email?: string;
  interestedProduct: string;
  status?: 'Did Not Complete Order' | 'Ordered';
}): Promise<void> {
  try {
    await fetch('/api/analytics/lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Ignore lead capture errors gracefully
  }
}

export async function apiGetAnalyticsSummary(token: string): Promise<AnalyticsSummary | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/analytics/summary', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean } & AnalyticsSummary;
    return data.ok ? data : null;
  } catch {
    return null;
  }
}

export const DEFAULT_WEIGHT_SLABS: WeightSlab[] = [
  { id: 'slab_0_1', minWeightKg: 0, maxWeightKg: 1, insideCharge: 60, outsideCharge: 120 },
  { id: 'slab_1_2', minWeightKg: 1, maxWeightKg: 2, insideCharge: 80, outsideCharge: 150 },
  { id: 'slab_2_3', minWeightKg: 2, maxWeightKg: 3, insideCharge: 100, outsideCharge: 180 },
  { id: 'slab_3_4', minWeightKg: 3, maxWeightKg: 4, insideCharge: 120, outsideCharge: 210 },
  { id: 'slab_4_5', minWeightKg: 4, maxWeightKg: 5, insideCharge: 140, outsideCharge: 240 },
  { id: 'slab_5_6', minWeightKg: 5, maxWeightKg: 6, insideCharge: 160, outsideCharge: 270 },
];

export function getEffectiveWeightSlabs(settings: StoreSettings): WeightSlab[] {
  if (Array.isArray(settings.weightSlabs) && settings.weightSlabs.length > 0) {
    return [...settings.weightSlabs].sort((a, b) => a.maxWeightKg - b.maxWeightKg);
  }
  const baseIn = Number(settings.insideCharge) || 60;
  const baseOut = Number(settings.outsideCharge) || 120;
  return [
    { id: 'slab_0_1', minWeightKg: 0, maxWeightKg: 1, insideCharge: baseIn, outsideCharge: baseOut },
    { id: 'slab_1_2', minWeightKg: 1, maxWeightKg: 2, insideCharge: baseIn + 20, outsideCharge: baseOut + 30 },
    { id: 'slab_2_3', minWeightKg: 2, maxWeightKg: 3, insideCharge: baseIn + 40, outsideCharge: baseOut + 60 },
    { id: 'slab_3_4', minWeightKg: 3, maxWeightKg: 4, insideCharge: baseIn + 60, outsideCharge: baseOut + 90 },
    { id: 'slab_4_5', minWeightKg: 4, maxWeightKg: 5, insideCharge: baseIn + 80, outsideCharge: baseOut + 120 },
    { id: 'slab_5_6', minWeightKg: 5, maxWeightKg: 6, insideCharge: baseIn + 100, outsideCharge: baseOut + 150 },
  ];
}

export function calculatePostOfficeDeliveryCharge(
  totalWeightKg: number,
  settings: StoreSettings
): { charge: number; extraKg: number } {
  const safeWeight = Math.max(
    0.1,
    Number.isFinite(totalWeightKg) && totalWeightKg > 0
      ? totalWeightKg
      : settings.defaultBaseWeightKg || 0.5
  );
  const upTo1 = Math.max(0, Math.round(Number(settings.postOfficeUpTo1KgCharge ?? 30)));
  const oneTo6 = Math.max(0, Math.round(Number(settings.postOffice1To6KgCharge ?? 60)));
  const extraRate = Math.max(0, Math.round(Number(settings.postOfficeExtraKgCharge ?? 15)));
  if (safeWeight <= 1 + 0.0001) {
    return { charge: upTo1, extraKg: 0 };
  }
  if (safeWeight <= 6 + 0.0001) {
    return { charge: oneTo6, extraKg: 0 };
  }
  const extraKg = Math.ceil(Math.max(0, safeWeight - 6));
  return { charge: Math.max(0, Math.round(oneTo6 + extraKg * extraRate)), extraKg };
}

export function calculateWeightBasedDeliveryCharge(
  totalWeightKg: number,
  isInsideCity: boolean,
  settings: StoreSettings
): { charge: number; matchedSlab: WeightSlab | null; extraKg: number } {
  const safeWeight = Math.max(0.1, Number.isFinite(totalWeightKg) && totalWeightKg > 0 ? totalWeightKg : settings.defaultBaseWeightKg || 0.5);
  const slabs = getEffectiveWeightSlabs(settings);
  for (const slab of slabs) {
    if (safeWeight <= slab.maxWeightKg + 0.0001) {
      return {
        charge: Math.max(0, Math.round(isInsideCity ? slab.insideCharge : slab.outsideCharge)),
        matchedSlab: slab,
        extraKg: 0,
      };
    }
  }
  const maxSlab = slabs[slabs.length - 1];
  const extraKg = Math.ceil(Math.max(0, safeWeight - maxSlab.maxWeightKg));
  const extraRate = isInsideCity
    ? Math.max(0, Math.round(Number(settings.extraKgInsideCharge) || 20))
    : Math.max(0, Math.round(Number(settings.extraKgOutsideCharge) || 30));
  const base = isInsideCity ? maxSlab.insideCharge : maxSlab.outsideCharge;
  return {
    charge: Math.max(0, Math.round(base + extraKg * extraRate)),
    matchedSlab: maxSlab,
    extraKg,
  };
}

export function getFreeDeliveryThreshold(settings: StoreSettings): number {
  const val = Number(settings.freeDeliveryMinAmount);
  return Number.isFinite(val) && val >= 0 ? val : 1000;
}

export function evaluateFreeDelivery(
  items: { isFreeDelivery?: boolean; price: number; qty: number }[],
  subtotal: number,
  settings: StoreSettings
): {
  isFree: boolean;
  reason: 'product' | 'threshold' | null;
  threshold: number;
  remaining: number;
} {
  const threshold = getFreeDeliveryThreshold(settings);
  const hasFreeProduct = items.some((i) => Boolean(i.isFreeDelivery));
  if (hasFreeProduct) {
    return { isFree: true, reason: 'product', threshold, remaining: 0 };
  }
  if (threshold > 0 && subtotal >= threshold) {
    return { isFree: true, reason: 'threshold', threshold, remaining: 0 };
  }
  return {
    isFree: false,
    reason: null,
    threshold,
    remaining: Math.max(0, Math.round(threshold - subtotal)),
  };
}

export function getOrderTimelineStep(statusRaw: string): number {
  const s = String(statusRaw || '').trim().toLowerCase();
  if (s === 'delivered' || s === 'ডেলিভার্ড' || s === 'সম্পন্ন') return 4;
  if (
    s === 'sent to pathao' ||
    s === 'in transit' ||
    s === 'shipped' ||
    s === 'কুরিয়ারে' ||
    s === 'কুরিয়ারে'
  ) {
    return 3;
  }
  if (s === 'processing' || s === 'প্রসেসিং' || s === 'packed') return 2;
  if (s === 'accepted' || s === 'order accepted' || s === 'confirmed' || s === 'কনফার্মড') return 1;
  return 0;
}

export function getTrackingStatusMessageBn(
  statusRaw: string,
  consignmentId?: string
): string {
  const s = String(statusRaw || '').trim().toLowerCase();
  if (s === 'delivered' || s === 'ডেলিভার্ড' || s === 'সম্পন্ন') {
    return 'ডেলিভারি সম্পন্ন হয়েছে। ধন্যবাদ! (Delivered)';
  }
  if (
    s === 'sent to pathao' ||
    s === 'in transit' ||
    s === 'shipped' ||
    consignmentId
  ) {
    return `আপনার পার্সেলটি পাঠাও কুরিয়ারে হস্তান্তর করা হয়েছে। (Consignment ID: ${consignmentId || 'N/A'})`;
  }
  if (s === 'processing' || s === 'প্রসেসিং') {
    return 'আপনার প্রোডাক্টটি ডেলিভারির জন্য প্রসেস হচ্ছে, অতি দ্রুত আপনি পণ্যটি হাতে পেয়ে যাবেন! (Processing for Delivery)';
  }
  return 'আপনার অর্ডারটি কনফার্মেশনের অপেক্ষায় আছে। (Order Received)';
}

export function isInitialPendingStatus(statusRaw: string): boolean {
  const s = String(statusRaw || '').trim().toLowerCase();
  return !s || s === 'pending' || s === 'placed' || s === 'order placed' || s === 'নতুন';
}

export function isAlreadyDispatchedOrDone(statusRaw: string, consignmentId?: string): boolean {
  if (consignmentId) return true;
  const s = String(statusRaw || '').trim().toLowerCase();
  return (
    s === 'sent to pathao' ||
    s === 'in transit' ||
    s === 'delivered' ||
    s === 'ডেলিভার্ড' ||
    s === 'সম্পন্ন'
  );
}

// =========================================================================
// Direct Product Share Link
// =========================================================================
export function buildProductShareUrl(productId: number, siteUrl?: string): string {
  const origin =
    typeof window !== 'undefined' && window.location.origin && window.location.origin !== 'null'
      ? window.location.origin
      : (siteUrl || '').replace(/\/+$/, '');
  const base = origin || '';
  return `${base}/?product=${encodeURIComponent(String(productId))}`;
}

// =========================================================================
// Customer Auth, Profile, Wishlist & Orders API helpers
// =========================================================================
export async function apiCustomerRegister(payload: {
  name: string;
  phone?: string;
  email?: string;
  password: string;
}): Promise<{ ok: boolean; token?: string; customer?: CustomerProfile; error?: string }> {
  try {
    const res = await fetch('/api/customer/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      token?: string;
      customer?: CustomerProfile;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok && data.token && data.customer),
      token: data.token,
      customer: data.customer,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiCustomerLogin(payload: {
  identifier: string;
  password: string;
}): Promise<{ ok: boolean; token?: string; customer?: CustomerProfile; error?: string }> {
  try {
    const res = await fetch('/api/customer/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      token?: string;
      customer?: CustomerProfile;
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok && data.token && data.customer),
      token: data.token,
      customer: data.customer,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiCustomerLogout(token: string): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/customer/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // ignore logout network errors
  }
}

export async function apiGetCustomerMe(token: string): Promise<CustomerProfile | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/customer/me', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; customer?: CustomerProfile };
    return data.ok && data.customer ? data.customer : null;
  } catch {
    return null;
  }
}

export async function apiUpdateCustomerProfile(
  payload: { name: string; phone?: string; email?: string },
  token: string
): Promise<{ ok: boolean; customer?: CustomerProfile; error?: string }> {
  try {
    const res = await fetch('/api/customer/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      customer?: CustomerProfile;
      error?: string;
    };
    return { ok: Boolean(res.ok && data.ok), customer: data.customer, error: data.error };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiUpdateCustomerWishlist(
  wishlistProductIds: number[],
  token: string
): Promise<{ ok: boolean; wishlistProductIds?: number[] }> {
  try {
    const res = await fetch('/api/customer/wishlist', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ wishlistProductIds }),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { ok?: boolean; wishlistProductIds?: number[] };
    return { ok: Boolean(data.ok), wishlistProductIds: data.wishlistProductIds };
  } catch {
    return { ok: false };
  }
}

export async function apiGetCustomerOrders(token: string): Promise<PublicTrackedOrder[] | null> {
  if (!token) return null;
  try {
    const res = await fetch('/api/customer/orders', {
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { ok?: boolean; orders?: PublicTrackedOrder[] };
    return data.ok && Array.isArray(data.orders) ? data.orders : null;
  } catch {
    return null;
  }
}

// =========================================================================
// Product Reviews API helpers
// =========================================================================
export async function apiGetReviews(productId?: number): Promise<ProductReview[]> {
  try {
    const query = productId ? `?productId=${encodeURIComponent(String(productId))}` : '';
    const res = await fetch(`/api/reviews${query}`, { cache: 'no-store' });
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; reviews?: ProductReview[] };
    return data.ok && Array.isArray(data.reviews) ? data.reviews : [];
  } catch {
    return [];
  }
}

export async function apiSubmitReview(
  payload: {
    productId: number;
    orderId?: string;
    rating: number;
    comment: string;
    photos: string[];
  },
  token: string
): Promise<{
  ok: boolean;
  review?: ProductReview;
  product?: Product;
  reviews?: ProductReview[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      review?: ProductReview;
      product?: Product;
      reviews?: ProductReview[];
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      review: data.review,
      product: data.product,
      reviews: data.reviews,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiDeleteReview(
  reviewId: string,
  token: string
): Promise<{ ok: boolean; product?: Product; reviews?: ProductReview[]; error?: string }> {
  try {
    const res = await fetch(`/api/reviews/${encodeURIComponent(reviewId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = (await res.json()) as {
      ok?: boolean;
      product?: Product;
      reviews?: ProductReview[];
      error?: string;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      product: data.product,
      reviews: data.reviews,
      error: data.error,
    };
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}
