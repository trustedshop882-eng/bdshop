import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Save, ShieldCheck, Truck } from 'lucide-react';
import { PathaoConfigAdminView } from '../types';
import { apiGetPathaoConfig, apiSavePathaoConfig } from '../utils/helpers';

interface AdminPathaoSettingsProps {
  adminToken: string;
  onBack?: () => void;
  onSaved?: (cfg: PathaoConfigAdminView) => void;
  showNotice: (msg: string, type?: 'success' | 'error') => void;
}

export const AdminPathaoSettings: React.FC<AdminPathaoSettingsProps> = ({
  adminToken,
  onBack,
  onSaved,
  showNotice,
}) => {
  const [environment, setEnvironment] = useState<'production' | 'sandbox'>('production');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [storeId, setStoreId] = useState('');
  const [meta, setMeta] = useState<PathaoConfigAdminView | null>(null);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    if (!adminToken) return;
    const cfg = await apiGetPathaoConfig(adminToken);
    if (cfg) {
      setMeta(cfg);
      setEnvironment(cfg.environment);
      setClientId(cfg.clientId || '');
      setUsername(cfg.username || '');
      setStoreId(cfg.storeId || '');
    }
  }, [adminToken]);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await apiSavePathaoConfig(
      {
        environment,
        clientId: clientId.trim(),
        ...(clientSecret.trim() ? { clientSecret: clientSecret.trim() } : {}),
        username: username.trim(),
        ...(password.trim() ? { password: password.trim() } : {}),
        storeId: storeId.trim(),
      },
      adminToken
    );
    setSaving(false);

    if (!res.ok || !res.config) {
      showNotice(res.error || 'Failed to save Pathao settings.', 'error');
      return;
    }

    setMeta(res.config);
    setClientSecret('');
    setPassword('');
    onSaved?.(res.config);
    showNotice('Pathao Merchant API settings saved securely on the server.', 'success');
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38] transition hover:bg-slate-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          ) : null}
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1E38] text-[#F97316]">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm font-black text-[#0B1E38]">Pathao Courier Merchant API</h3>
            <p className="text-[11px] text-slate-500">
              All credentials are stored securely on the server only.
            </p>
          </div>
        </div>
        {meta?.configured ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-extrabold text-emerald-800">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Connected ({meta.source === 'database' ? 'DB' : 'Env'})
          </span>
        ) : (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-[11px] font-extrabold text-amber-800">
            Setup Required
          </span>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-3.5">
        <div>
          <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Environment</label>
          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setEnvironment('production')}
              className={`cursor-pointer rounded-lg py-2 text-xs font-extrabold transition ${
                environment === 'production'
                  ? 'bg-[#0B1E38] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1E38]'
              }`}
            >
              Production (Live)
            </button>
            <button
              type="button"
              onClick={() => setEnvironment('sandbox')}
              className={`cursor-pointer rounded-lg py-2 text-xs font-extrabold transition ${
                environment === 'sandbox'
                  ? 'bg-[#F97316] text-white shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1E38]'
              }`}
            >
              Sandbox (Test)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Client ID</label>
            <input
              type="text"
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              placeholder="Pathao Client ID"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
              Client Secret {meta?.hasClientSecret ? '(Saved)' : ''}
            </label>
            <input
              type="password"
              value={clientSecret}
              onChange={(e) => setClientSecret(e.target.value)}
              placeholder={meta?.hasClientSecret ? '•••••••• (Enter new secret to change)' : 'Client Secret'}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
              Merchant Username / Email
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="merchant@email.com"
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-[#0B1E38]">
              Merchant Password {meta?.hasPassword ? '(Saved)' : ''}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={meta?.hasPassword ? '•••••••• (Enter new password to change)' : 'Merchant Password'}
              className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-bold text-[#0B1E38]">Store ID</label>
          <input
            type="text"
            value={storeId}
            onChange={(e) => setStoreId(e.target.value)}
            placeholder="e.g. 123456"
            className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-xs font-semibold text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white sm:w-56"
          />
        </div>

        <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-[11px] text-slate-600">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
          <span>
            Client Secret and Password are never returned to the browser. Pathao API requests are sent strictly from the server.
          </span>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0B1E38] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#10294b] disabled:opacity-60"
        >
          <Save className="h-4 w-4 text-[#F97316]" />
          {saving ? 'Saving...' : 'Save Pathao Settings'}
        </button>
      </form>
    </div>
  );
};
