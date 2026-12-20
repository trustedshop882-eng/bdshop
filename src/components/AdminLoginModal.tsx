import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { AppLanguage } from '../types';
import { getTranslations } from '../utils/i18n';
import { ensureEnglishText } from '../utils/localize';
import { AdminLockMultiIcon } from './AdminColorIcons';

interface AdminLoginModalProps {
  isOpen: boolean;
  lang?: AppLanguage;
  errorMsg: string;
  onClose: () => void;
  onSubmit: (password: string) => void;
}

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  lang = 'en',
  errorMsg,
  onClose,
  onSubmit,
}) => {
  const t = getTranslations(lang);
  const isBn = lang === 'bn';
  const [password, setPassword] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(password);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl">
        <div className="mb-3 flex items-center justify-start">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-extrabold text-[#0B1E38] hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.back}</span>
          </button>
        </div>

        <div className="mb-4 flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 ring-1 ring-indigo-200">
            <AdminLockMultiIcon className="h-5 w-5" />
          </span>
          <h3 className="text-lg font-bold text-[#0B1E38]">{t.adminLogin}</h3>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            ref={inputRef}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isBn ? 'পাসওয়ার্ড লিখুন' : 'Enter password'}
            autoComplete="current-password"
            className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-[#0B1E38]"
          />

          {errorMsg ? (
            <p className="text-xs font-semibold text-red-600">
              {isBn ? errorMsg : ensureEnglishText(errorMsg)}
            </p>
          ) : null}

          <div className="flex gap-2.5 pt-1">
            <button
              type="submit"
              className="min-h-[42px] flex-1 cursor-pointer rounded-xl bg-[#0B1E38] px-4 py-2 text-sm font-bold text-white hover:bg-[#132d52]"
            >
              {isBn ? 'লগইন' : 'Login'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] flex-1 cursor-pointer rounded-xl bg-slate-200 px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-300"
            >
              {t.cancel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

