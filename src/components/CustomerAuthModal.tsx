import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, LogIn, UserPlus, X } from 'lucide-react';
import { AppLanguage, CustomerProfile } from '../types';
import { fsSaveCustomerRegistration } from '../lib/firestoreStore';
import { apiCustomerLogin, apiCustomerRegister } from '../utils/helpers';
import { getTranslations } from '../utils/i18n';

interface CustomerAuthModalProps {
  open: boolean;
  lang: AppLanguage;
  onClose: () => void;
  onAuthSuccess: (customer: CustomerProfile, token: string) => void;
  onAdminTrigger?: () => void;
}

export const CustomerAuthModal: React.FC<CustomerAuthModalProps> = ({
  open,
  lang,
  onClose,
  onAuthSuccess,
  onAdminTrigger,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!open) return null;
  const t = getTranslations(lang);

  const mapAuthError = (code?: string): string => {
    const isBn = lang === 'bn';
    switch (code) {
      case 'NAME_REQUIRED':
        return isBn ? 'আপনার পূর্ণ নাম লিখুন।' : 'Please enter your full name.';
      case 'PASSWORD_TOO_SHORT':
        return isBn ? 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'Password must be at least 6 characters.';
      case 'PHONE_OR_EMAIL_REQUIRED':
        return isBn
          ? 'সঠিক বাংলাদেশি মোবাইল নম্বর অথবা জিমেইল ঠিকানা দিন।'
          : 'Please enter a valid mobile number or Gmail address.';
      case 'ACCOUNT_EXISTS':
        return isBn
          ? 'এই মোবাইল বা জিমেইল দিয়ে ইতোমধ্যে অ্যাকাউন্ট খোলা আছে।'
          : 'An account already exists with this mobile number or email.';
      case 'INVALID_CREDENTIALS':
        return isBn
          ? 'মোবাইল/জিমেইল অথবা পাসওয়ার্ড সঠিক নয়।'
          : 'Invalid mobile/email or password.';
      case 'CREDENTIALS_REQUIRED':
        return isBn
          ? 'মোবাইল/জিমেইল এবং পাসওয়ার্ড দিন।'
          : 'Please enter your mobile/email and password.';
      default:
        return isBn ? 'সমস্যা হয়েছে, আবার চেষ্টা করুন।' : 'Something went wrong. Please try again.';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const trimmedId = identifier.trim();

    if (mode === 'login') {
      setLoading(true);
      const res = await apiCustomerLogin({ identifier: trimmedId, password });
      setLoading(false);
      if (!res.ok || !res.customer || !res.token) {
        setErrorMsg(mapAuthError(res.error));
        return;
      }
      onAuthSuccess(res.customer, res.token);
      setPassword('');
      onClose();
      return;
    }

    if (!trimmedId) {
      setErrorMsg(mapAuthError('PHONE_OR_EMAIL_REQUIRED'));
      return;
    }

    if (password !== confirmPw) {
      setErrorMsg(lang === 'bn' ? 'পাসওয়ার্ড দুটি মিলছে না।' : 'Passwords do not match.');
      return;
    }

    const isEmail = trimmedId.includes('@');
    setLoading(true);
    const res = await apiCustomerRegister({
      name: name.trim(),
      phone: isEmail ? '' : trimmedId,
      email: isEmail ? trimmedId : '',
      password,
    });
    setLoading(false);
    if (!res.ok || !res.customer || !res.token) {
      setErrorMsg(mapAuthError(res.error));
      return;
    }
    // Sync safe customer registration profile (NO password!) to Firebase Firestore
    void fsSaveCustomerRegistration(res.customer);
    onAuthSuccess(res.customer, res.token);
    setPassword('');
    setConfirmPw('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1E38]/65 p-3 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Top bar with universal Back */}
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#F8FAFC] px-3 py-1.5 text-xs font-extrabold text-[#0B1E38] hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>{t.back}</span>
          </button>
          <span
            onClick={onAdminTrigger}
            className="text-xs font-black text-[#0B1E38]"
          >
            {mode === 'login' ? t.login : t.createAccount}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-[#0B1E38] hover:bg-[#0B1E38] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode switch */}
        <div className="grid grid-cols-2 gap-1.5 bg-[#F8FAFC] p-2">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg('');
            }}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition ${
              mode === 'login'
                ? 'bg-[#0B1E38] text-white shadow-xs'
                : 'text-[#0B1E38] hover:bg-slate-200/70'
            }`}
          >
            <LogIn className="h-3.5 w-3.5 text-[#F97316]" />
            {t.login}
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg('');
            }}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-black transition ${
              mode === 'register'
                ? 'bg-[#0B1E38] text-white shadow-xs'
                : 'text-[#0B1E38] hover:bg-slate-200/70'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5 text-[#F97316]" />
            {t.createAccount}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 p-4 sm:p-5">
          {mode === 'login' ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                  {lang === 'bn' ? 'জিমেইল / মোবাইল নম্বর *' : 'Gmail / Mobile Number *'}
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="01XXXXXXXXX / example@gmail.com"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                  {t.password}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 pr-10 text-sm font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-[#0B1E38]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                  {t.fullName}
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={lang === 'bn' ? 'আপনার নাম' : 'Your full name'}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                  {lang === 'bn' ? 'জিমেইল / মোবাইল নম্বর *' : 'Gmail / Mobile Number *'}
                </label>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="01XXXXXXXXX / example@gmail.com"
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 text-sm font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                  {t.password}
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 pr-10 text-sm font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-[#0B1E38]"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[#0B1E38]">
                  {t.confirmPassword}
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 pr-10 text-sm font-medium text-[#0B1E38] outline-none focus:border-[#0B1E38] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPw((v) => !v)}
                    aria-label={showConfirmPw ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer p-1 text-slate-400 hover:text-[#0B1E38]"
                  >
                    {showConfirmPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
            </>
          )}

          {errorMsg && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B1E38] py-3 text-sm font-black text-white shadow-sm transition hover:bg-[#122b4f] disabled:opacity-60"
          >
            {loading
              ? lang === 'bn'
                ? 'অপেক্ষা করুন...'
                : 'Please wait...'
              : mode === 'login'
                ? t.login
                : t.createAccount}
          </button>
        </form>
      </div>
    </div>
  );
};
