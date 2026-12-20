import {
  AdminNotificationItem,
  AffiliateAccount,
  AffiliateWithdrawalRequest,
  BusinessAdvisorSummary,
  ChatThread,
  CustomerAddress,
  CustomerProfile,
  Product,
} from '../types';

export async function apiTrackAddToCart(productId: number): Promise<void> {
  try {
    await fetch('/api/analytics/add-to-cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId }),
    });
  } catch {
    // non-blocking
  }
}

export async function apiGetBusinessAdvisor(
  range: 'realtime' | 'yesterday' | '7d' | '30d',
  adminToken: string
): Promise<BusinessAdvisorSummary | null> {
  try {
    const res = await fetch(`/api/analytics/business-advisor?range=${encodeURIComponent(range)}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.ok ? (data as BusinessAdvisorSummary) : null;
  } catch {
    return null;
  }
}

export async function apiPatchProductStatus(
  id: number,
  payload: { status?: 'Active' | 'Inactive'; deleted?: boolean },
  adminToken: string
): Promise<{ ok: boolean; products?: Product[] }> {
  try {
    const res = await fetch(`/api/products/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function apiUpdateOrderSubStatus(
  orderId: string,
  subStatus: 'to_pack' | 'to_arrange_shipment' | 'to_handover',
  adminToken: string
): Promise<boolean> {
  try {
    const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ subStatus }),
    });
    const data = await res.json();
    return Boolean(data?.ok);
  } catch {
    return false;
  }
}

export async function apiCustomerChangePassword(
  currentPassword: string,
  newPassword: string,
  token: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/customer/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiSaveCustomerAddresses(
  addresses: CustomerAddress[],
  token: string
): Promise<{ ok: boolean; addresses?: CustomerAddress[]; customer?: CustomerProfile }> {
  try {
    const res = await fetch('/api/customer/addresses', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ addresses }),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function apiUpdateCustomerExtras(
  payload: {
    name: string;
    phone?: string;
    email?: string;
    gender?: string;
    birthday?: string;
    quickLoginEnabled?: boolean;
  },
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
    return await res.json();
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

// Affiliate APIs
export async function apiTrackAffiliateClick(ref: string): Promise<void> {
  try {
    await fetch('/api/affiliate/track-click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ref }),
    });
  } catch {
    // non-blocking
  }
}

export async function apiGetMyAffiliate(token: string): Promise<{
  ok: boolean;
  account: AffiliateAccount | null;
  withdrawals: AffiliateWithdrawalRequest[];
  orders: {
    orderId: string;
    date: string;
    status: string;
    total: number;
    commissionAmount: number;
    commissionStatus: string;
  }[];
} | null> {
  try {
    const res = await fetch('/api/affiliate/me', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiRegisterAffiliate(
  token: string
): Promise<{ ok: boolean; account?: AffiliateAccount }> {
  try {
    const res = await fetch('/api/affiliate/register', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function apiRequestAffiliateWithdrawal(
  payload: { method: 'bKash' | 'Nagad'; phone: string; amount: number },
  token: string
): Promise<{
  ok: boolean;
  error?: string;
  minWithdraw?: number;
  withdrawal?: AffiliateWithdrawalRequest;
  account?: AffiliateAccount;
}> {
  try {
    const res = await fetch('/api/affiliate/withdraw', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    return await res.json();
  } catch {
    return { ok: false, error: 'NETWORK_ERROR' };
  }
}

export async function apiAdminGetAffiliates(adminToken: string): Promise<{
  ok: boolean;
  affiliates: AffiliateAccount[];
  withdrawals: AffiliateWithdrawalRequest[];
} | null> {
  try {
    const res = await fetch('/api/admin/affiliates', {
      headers: { Authorization: `Bearer ${adminToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiAdminUpdateAffiliateStatus(
  memberId: string,
  status: 'approved' | 'pending' | 'rejected',
  adminToken: string
): Promise<{ ok: boolean; account?: AffiliateAccount }> {
  try {
    const res = await fetch(`/api/admin/affiliates/${encodeURIComponent(memberId)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status }),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function apiAdminProcessWithdrawal(
  id: string,
  status: 'Paid' | 'Rejected',
  adminToken: string,
  note = ''
): Promise<{ ok: boolean; withdrawal?: AffiliateWithdrawalRequest }> {
  try {
    const res = await fetch(`/api/admin/affiliate-withdrawals/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ status, note }),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

// Customer & Admin Messages APIs
export interface CustomerMessagesResponse {
  ok: boolean;
  thread: ChatThread | null;
  orderUpdates: {
    id: string;
    orderId: string;
    status: string;
    total: number;
    date: string;
    pathaoConsignmentId?: string;
    title: string;
    text: string;
    createdAt: number;
  }[];
  promos: { id: string; title: string; text: string; createdAt: number }[];
}

export async function apiGetCustomerMessages(
  token: string
): Promise<CustomerMessagesResponse | null> {
  try {
    const res = await fetch('/api/customer/messages', {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiSendCustomerMessage(
  text: string,
  token: string
): Promise<{ ok: boolean; thread?: ChatThread }> {
  try {
    const res = await fetch('/api/customer/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text }),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function apiAdminGetMessages(adminToken: string): Promise<{
  ok: boolean;
  threads: ChatThread[];
  notifications: AdminNotificationItem[];
} | null> {
  try {
    const res = await fetch('/api/admin/messages', {
      headers: { Authorization: `Bearer ${adminToken}` },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiAdminReplyMessage(
  threadId: string,
  text: string,
  adminToken: string
): Promise<{ ok: boolean; thread?: ChatThread }> {
  try {
    const res = await fetch(`/api/admin/messages/${encodeURIComponent(threadId)}/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ text }),
    });
    return await res.json();
  } catch {
    return { ok: false };
  }
}

export async function apiAdminMarkNotificationsRead(adminToken: string): Promise<void> {
  try {
    await fetch('/api/admin/notifications/read-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  } catch {
    // non-blocking
  }
}

// Persistent referral code helpers
const REF_KEY = 'trusted_shop_ref_code';
export function getStoredAffiliateRef(): string {
  try {
    return localStorage.getItem(REF_KEY) || '';
  } catch {
    return '';
  }
}
export function setStoredAffiliateRef(code: string): void {
  try {
    if (code) localStorage.setItem(REF_KEY, code.toUpperCase().slice(0, 32));
  } catch {
    // ignore
  }
}
