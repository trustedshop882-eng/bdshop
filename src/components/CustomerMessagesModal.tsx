import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  MessageCircle,
  Package,
  RefreshCw,
  Send,
  Tag,
  X,
} from 'lucide-react';
import { AppLanguage, CustomerProfile } from '../types';
import {
  CustomerMessagesResponse,
  apiGetCustomerMessages,
  apiSendCustomerMessage,
} from '../utils/apiExtended';
import { formatLocalizedNumber } from '../utils/localize';

interface CustomerMessagesModalProps {
  open: boolean;
  lang: AppLanguage;
  customer: CustomerProfile | null;
  customerToken: string;
  onClose: () => void;
  onOpenAuth: () => void;
}

type MsgTab = 'chats' | 'orders' | 'alerts' | 'promos';

export const CustomerMessagesModal: React.FC<CustomerMessagesModalProps> = ({
  open,
  lang,
  customer,
  customerToken,
  onClose,
  onOpenAuth,
}) => {
  const [tab, setTab] = useState<MsgTab>('chats');
  const [data, setData] = useState<CustomerMessagesResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const isBn = lang === 'bn';

  const load = useCallback(async () => {
    if (!open || !customerToken) return;
    setLoading(true);
    const res = await apiGetCustomerMessages(customerToken);
    if (res) setData(res);
    setLoading(false);
  }, [open, customerToken]);

  useEffect(() => {
    if (open && customerToken) {
      void load();
    }
  }, [open, customerToken, load]);

  if (!open) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !customerToken) return;
    setSending(true);
    const res = await apiSendCustomerMessage(text, customerToken);
    setSending(false);
    if (res.ok && res.thread) {
      setDraft('');
      setData((prev) => ({
        ok: true,
        thread: res.thread!,
        orderUpdates: prev?.orderUpdates || [],
        promos: prev?.promos || [],
      }));
    }
  };

  const tabs: { id: MsgTab; label: string; icon: React.ReactNode; color: string }[] = [
    {
      id: 'chats',
      label: isBn ? 'চ্যাট' : 'Chats',
      icon: <MessageCircle className="h-5 w-5" />,
      color: 'bg-blue-500 text-white',
    },
    {
      id: 'orders',
      label: isBn ? 'অর্ডার' : 'Orders',
      icon: <Package className="h-5 w-5" />,
      color: 'bg-[#F85606] text-white',
    },
    {
      id: 'alerts',
      label: isBn ? 'অ্যালার্ট' : 'Alerts',
      icon: <Bell className="h-5 w-5" />,
      color: 'bg-amber-500 text-white',
    },
    {
      id: 'promos',
      label: isBn ? 'প্রোমো' : 'Promos',
      icon: <Tag className="h-5 w-5" />,
      color: 'bg-rose-500 text-white',
    },
  ];

  const messages = data?.thread?.messages || [];
  const orderUpdates = data?.orderUpdates || [];
  const promos = data?.promos || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E38]/60 p-2 backdrop-blur-xs sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[90vh] max-h-[680px] w-full max-w-lg flex-col overflow-hidden rounded-3xl bg-[#F8FAFC] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between bg-[#0B1E38] px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <h2 className="text-sm font-black">{isBn ? 'মেসেজ' : 'Messages'}</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {customer && (
              <button
                type="button"
                onClick={load}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                aria-label="Refresh messages"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Circular Category Filter Icons */}
        <div className="grid grid-cols-4 gap-2 border-b border-slate-200 bg-white px-4 py-3">
          {tabs.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className="flex cursor-pointer flex-col items-center gap-1.5"
              >
                <span
                  className={`flex h-11 w-11 items-center justify-center rounded-full shadow-xs transition ${
                    active
                      ? `${t.color} ring-2 ring-[#0B1E38] ring-offset-2`
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.icon}
                </span>
                <span
                  className={`text-[11px] font-extrabold ${
                    active ? 'text-[#0B1E38]' : 'text-slate-500'
                  }`}
                >
                  {t.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        {!customer ? (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <MessageCircle className="mb-3 h-12 w-12 text-slate-300" />
            <h3 className="text-sm font-black text-[#0B1E38]">
              {isBn ? 'মেসেজ দেখতে লগইন করুন' : 'Sign in to view your messages'}
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              {isBn
                ? 'অর্ডার আপডেট, প্রোমো অফার এবং সাপোর্ট চ্যাট দেখতে লগইন করুন।'
                : 'Get real-time order updates, promo offers, and chat directly with Trusted Shop.'}
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAuth();
              }}
              className="mt-5 cursor-pointer rounded-xl bg-[#F85606] px-6 py-2.5 text-xs font-black text-white shadow-sm"
            >
              {isBn ? 'লগইন / অ্যাকাউন্ট খুলুন' : 'Login / Register'}
            </button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3.5">
            {tab === 'chats' && (
              <div className="space-y-2.5">
                {messages.length === 0 ? (
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
                    <MessageCircle className="mx-auto mb-2 h-8 w-8 text-[#F85606]/70" />
                    <p className="text-xs font-black text-[#0B1E38]">
                      {isBn ? 'আমাদের সাথে সরাসরি চ্যাট করুন' : 'Chat with Trusted Shop Support'}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {isBn
                        ? 'পণ্য, ডেলিভারি বা অর্ডার নিয়ে যেকোনো প্রশ্ন লিখুন।'
                        : 'Ask anything about products, delivery, or your orders.'}
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    const isCustomer = m.senderRole === 'customer';
                    return (
                      <div
                        key={m.id}
                        className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                            isCustomer
                              ? 'rounded-br-sm bg-[#0B1E38] text-white'
                              : 'rounded-bl-sm border border-slate-200 bg-white text-[#0B1E38]'
                          }`}
                        >
                          <div
                            className={`mb-0.5 text-[10px] font-black ${
                              isCustomer ? 'text-orange-300' : 'text-[#F85606]'
                            }`}
                          >
                            {isCustomer ? (isBn ? 'আপনি' : 'You') : m.senderName}
                          </div>
                          <p className="leading-relaxed">{m.text}</p>
                          <div
                            className={`mt-1 text-[9px] ${
                              isCustomer ? 'text-slate-300' : 'text-slate-400'
                            }`}
                          >
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {tab === 'orders' && (
              <div className="space-y-2.5">
                {orderUpdates.length === 0 ? (
                  <p className="py-10 text-center text-xs font-bold text-slate-400">
                    {isBn ? 'কোনো অর্ডার আপডেট নেই।' : 'No order updates yet.'}
                  </p>
                ) : (
                  orderUpdates.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#0B1E38]">{u.title}</span>
                        <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-black text-[#F85606]">
                          {u.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{u.text}</p>
                      <div className="mt-2 flex items-center justify-between text-[10px] font-semibold text-slate-400">
                        <span>{u.date}</span>
                        <span className="font-black text-[#0B1E38] tabular-nums">
                          ৳{formatLocalizedNumber(u.total, lang)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {tab === 'alerts' && (
              <div className="space-y-2.5">
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3.5">
                  <p className="text-xs font-black text-amber-900">
                    {isBn ? 'অ্যাকাউন্ট সুরক্ষা টিপস' : 'Account Security Notice'}
                  </p>
                  <p className="mt-1 text-[11px] text-amber-800">
                    {isBn
                      ? 'কখনোই আপনার পাসওয়ার্ড বা ওটিপি কারো সাথে শেয়ার করবেন না।'
                      : 'Never share your password or OTP with anyone. Trusted Shop will never ask for your password.'}
                  </p>
                </div>
                {orderUpdates.slice(0, 3).map((u) => (
                  <div
                    key={`al-${u.id}`}
                    className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
                  >
                    <p className="text-xs font-black text-[#0B1E38]">
                      #{u.orderId} — {u.status}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{u.text}</p>
                  </div>
                ))}
              </div>
            )}

            {tab === 'promos' && (
              <div className="space-y-2.5">
                {promos.length === 0 ? (
                  <p className="py-10 text-center text-xs font-bold text-slate-400">
                    {isBn ? 'বর্তমানে কোনো নতুন প্রোমো নেই।' : 'No active promos right now.'}
                  </p>
                ) : (
                  promos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-2xl border border-rose-100 bg-gradient-to-r from-orange-50 to-rose-50 p-3.5"
                    >
                      <div className="flex items-center gap-2">
                        <Tag className="h-4 w-4 text-[#F85606]" />
                        <span className="text-xs font-black text-[#0B1E38]">{p.title}</span>
                      </div>
                      <p className="mt-1 text-xs text-slate-700">{p.text}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* Composer for Chats tab */}
        {customer && tab === 'chats' && (
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={isBn ? 'আপনার মেসেজ লিখুন...' : 'Type a message...'}
              className="flex-1 rounded-full border border-slate-200 bg-[#F8FAFC] px-4 py-2.5 text-xs font-medium text-[#0B1E38] outline-none focus:border-[#F85606] focus:bg-white"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F85606] text-white shadow-sm transition hover:bg-[#e14b04] disabled:opacity-45"
              aria-label="Send message"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
