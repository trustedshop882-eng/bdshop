import React from 'react';

export const AdminLockMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 10V7.5a5 5 0 0 1 10 0V10"
      stroke="#2563EB"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <rect x="4" y="10" width="16" height="11" rx="3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.6" />
    <circle cx="12" cy="14.5" r="2.1" fill="#EF4444" />
    <path d="M12 16.5v2.2" stroke="#7F1D1D" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const AdminUnlockMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 10V7.2a5 5 0 0 1 9.6-2"
      stroke="#0EA5E9"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <rect x="4" y="10" width="16" height="11" rx="3" fill="#10B981" stroke="#047857" strokeWidth="1.6" />
    <circle cx="12" cy="15.2" r="2.3" fill="#FACC15" stroke="#A16207" strokeWidth="1.3" />
  </svg>
);

export const AdminDashboardMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="2.5" width="9" height="9" rx="2.3" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.4" />
    <rect x="13" y="2.5" width="8.5" height="6.5" rx="2" fill="#10B981" stroke="#047857" strokeWidth="1.4" />
    <rect x="13" y="10.5" width="8.5" height="11" rx="2.3" fill="#F59E0B" stroke="#B45309" strokeWidth="1.4" />
    <rect x="2.5" y="13" width="9" height="8.5" rx="2.2" fill="#EC4899" stroke="#BE185D" strokeWidth="1.4" />
  </svg>
);

export const UserSetupMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="9.5" cy="7.5" r="3.8" fill="#0EA5E9" stroke="#0369A1" strokeWidth="1.5" />
    <path
      d="M3 19.8c0-3.4 2.9-5.8 6.5-5.8 1.9 0 3.6.6 4.8 1.6"
      fill="#3B82F6"
      stroke="#1D4ED8"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <circle cx="17.5" cy="16.5" r="4" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
    <circle cx="17.5" cy="16.5" r="1.5" fill="#FFFFFF" />
    <path
      d="M17.5 11.2v1.3M17.5 20.5v1.3M12.2 16.5h1.3M21.5 16.5h1.3"
      stroke="#EF4444"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

export const PasswordKeyMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="8" cy="14" r="4.6" fill="#F59E0B" stroke="#B45309" strokeWidth="1.6" />
    <circle cx="8" cy="14" r="1.8" fill="#EF4444" />
    <path d="M11.6 11.2 19.8 4.2" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M16.5 7l2.5 2.5M18.8 5.1l2.1 2.1" stroke="#10B981" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const ScriptMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="3.5" width="19" height="17" rx="3.2" fill="#6366F1" stroke="#3730A3" strokeWidth="1.5" />
    <path d="m8.8 9-3.2 3 3.2 3" stroke="#FDE047" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="m15.2 9 3.2 3-3.2 3" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="m13.2 8-2.4 8" stroke="#FB7185" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);

export const BannerMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="4.5" width="19" height="14" rx="2.8" fill="#8B5CF6" stroke="#5B21B6" strokeWidth="1.5" />
    <circle cx="8.5" cy="9.5" r="2" fill="#FACC15" />
    <path d="m4 16.2 4.8-4.2 3.7 3.2 3.1-2.6 4.4 3.6" stroke="#34D399" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const QrFooterMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="3" width="7.5" height="7.5" rx="1.6" fill="#EC4899" stroke="#9D174D" strokeWidth="1.4" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.6" fill="#3B82F6" stroke="#1E40AF" strokeWidth="1.4" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.6" fill="#10B981" stroke="#065F46" strokeWidth="1.4" />
    <rect x="14" y="14" width="6.5" height="6.5" rx="1.4" fill="#F59E0B" stroke="#B45309" strokeWidth="1.3" />
  </svg>
);

export const VariantMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="8.5" cy="9" r="5" fill="#EF4444" stroke="#B91C1C" strokeWidth="1.5" />
    <circle cx="15.5" cy="9" r="5" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.5" fillOpacity="0.92" />
    <circle cx="12" cy="15.5" r="5" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" fillOpacity="0.95" />
    <circle cx="12" cy="11.5" r="1.9" fill="#10B981" stroke="#FFFFFF" strokeWidth="1" />
  </svg>
);

export const SubCategoryMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path d="M5 4v12a2 2 0 0 0 2 2h4" stroke="#6366F1" strokeWidth="2.3" strokeLinecap="round" />
    <rect x="3" y="3" width="8" height="5.2" rx="1.6" fill="#06B6D4" stroke="#0E7490" strokeWidth="1.4" />
    <rect x="11" y="14.5" width="10" height="6.2" rx="1.8" fill="#10B981" stroke="#047857" strokeWidth="1.4" />
    <circle cx="16.5" cy="8.5" r="3.2" fill="#F59E0B" stroke="#B45309" strokeWidth="1.4" />
  </svg>
);

export const SettingsMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
      stroke="#1D4ED8"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="#38BDF8"
    />
    <circle cx="12" cy="12" r="3.6" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
    <circle cx="12" cy="12" r="1.4" fill="#EF4444" />
  </svg>
);

export const DeliveryMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="5" width="12" height="11" rx="1.8" fill="#10B981" stroke="#047857" strokeWidth="1.6" />
    <path
      d="M14 9h4.2l2.8 3.2V16h-7V9Z"
      fill="#38BDF8"
      stroke="#0369A1"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="7" cy="17.5" r="2.4" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
    <circle cx="17.5" cy="17.5" r="2.4" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
    <path d="M5 9.5h6" stroke="#FEF08A" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const PaletteMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5C6.75 2.5 2.5 6.75 2.5 12c0 4.97 3.82 9 8.8 9.48.95.09 1.7-.72 1.45-1.64-.2-.73-.25-1.35.15-1.84.4-.5 1.15-.6 2.1-.6h2.2c2.42 0 4.3-1.88 4.3-4.3 0-5.86-4.25-10.6-9.5-10.6Z"
      fill="#A78BFA"
      stroke="#5B21B6"
      strokeWidth="1.7"
    />
    <circle cx="7.5" cy="10.5" r="1.9" fill="#EF4444" stroke="#FFFFFF" strokeWidth="0.9" />
    <circle cx="11" cy="7.2" r="1.9" fill="#FACC15" stroke="#FFFFFF" strokeWidth="0.9" />
    <circle cx="15.5" cy="8.5" r="1.9" fill="#10B981" stroke="#FFFFFF" strokeWidth="0.9" />
    <circle cx="16.8" cy="13" r="1.9" fill="#0EA5E9" stroke="#FFFFFF" strokeWidth="0.9" />
  </svg>
);

export const ProductMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5 3.5 7v10L12 21.5 20.5 17V7L12 2.5Z"
      fill="#FB923C"
      stroke="#9A3412"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path d="M3.5 7 12 11.5 20.5 7" stroke="#7C2D12" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M12 11.5v10" stroke="#7C2D12" strokeWidth="1.6" />
    <path d="M7.75 4.75 16.25 9.25" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const CategoryMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="3.5" width="8" height="8" rx="2" fill="#06B6D4" stroke="#0E7490" strokeWidth="1.5" />
    <rect x="13" y="3.5" width="8" height="8" rx="2" fill="#6366F1" stroke="#3730A3" strokeWidth="1.5" />
    <rect x="3" y="13.5" width="8" height="8" rx="2" fill="#10B981" stroke="#047857" strokeWidth="1.5" />
    <rect x="13" y="13.5" width="8" height="8" rx="2" fill="#F59E0B" stroke="#B45309" strokeWidth="1.5" />
  </svg>
);

export const CouponMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12.5 3H5.8A2.8 2.8 0 0 0 3 5.8v6.7a2 2 0 0 0 .59 1.41l7.5 7.5a2 2 0 0 0 2.82 0l6.5-6.5a2 2 0 0 0 0-2.82l-7.5-7.5A2 2 0 0 0 12.5 3Z"
      fill="#F43F5E"
      stroke="#9F1239"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="7.8" cy="7.8" r="1.8" fill="#FDE047" stroke="#A16207" strokeWidth="1.2" />
    <path d="m11 14 4-4" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const OrdersMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M5 7h14l1.2 13H3.8L5 7Z"
      fill="#2563EB"
      stroke="#1E3A8A"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 7V5.8a3.5 3.5 0 0 1 7 0V7"
      stroke="#F59E0B"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <circle cx="12" cy="13.5" r="2.5" fill="#FDE047" />
  </svg>
);

export const DailyOrdersMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="4" y="4" width="16" height="17" rx="2.5" fill="#0D9488" stroke="#115E59" strokeWidth="1.6" />
    <path d="M8 2.5v3M16 2.5v3" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M8 10h8M8 14h5" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" />
    <circle cx="16.5" cy="16.5" r="2.7" fill="#FDE047" stroke="#A16207" strokeWidth="1.2" />
  </svg>
);

export const HighlightPriorityMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="3" y="4" width="11" height="4.2" rx="1.6" fill="#F59E0B" stroke="#B45309" strokeWidth="1.4" />
    <rect x="3" y="10" width="11" height="4.2" rx="1.6" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="1.4" />
    <rect x="3" y="16" width="11" height="4.2" rx="1.6" fill="#10B981" stroke="#047857" strokeWidth="1.4" />
    <path
      d="M18.2 19V5.5m0 0-3 3m3-3 3 3"
      stroke="#EC4899"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ImageLinkMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="3.5" width="14" height="12" rx="2.4" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.5" />
    <circle cx="7" cy="7.8" r="1.6" fill="#FACC15" />
    <path
      d="m4 13.5 3.6-3.2 2.8 2.4 2.2-2 2.4 2.8"
      stroke="#10B981"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M13.5 17.2a2.8 2.8 0 0 1 0-4l1.5-1.5a2.8 2.8 0 0 1 4 4l-.9.9"
      stroke="#EC4899"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <path
      d="M17.5 16.8a2.8 2.8 0 0 1 0 4l-1.5 1.5a2.8 2.8 0 0 1-4-4l.9-.9"
      stroke="#6366F1"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const GmailMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="4.5" width="19" height="15" rx="2.6" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
    <path
      d="M3 7.2V17a2 2 0 0 0 2 2h1.5v-7.6L12 15.5l5.5-4.1V19H19a2 2 0 0 0 2-2V7.2"
      fill="#EA4335"
    />
    <path
      d="M3 7.2a2.2 2.2 0 0 1 3.5-1.7L12 9.6l5.5-4.1A2.2 2.2 0 0 1 21 7.2l-9 6.8-9-6.8Z"
      fill="#FBBC05"
    />
    <path d="M17.5 11.4V19H19a2 2 0 0 0 2-2V7.2l-3.5 2.6v1.6Z" fill="#34A853" />
    <path d="M3 7.2V17a2 2 0 0 0 2 2h1.5v-7.6L3 8.8V7.2Z" fill="#4285F4" />
  </svg>
);

export const FraudShieldMultiIcon: React.FC<{ className?: string }> = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 2.5 4.5 5.8v5.8c0 5 3.2 9.2 7.5 10.4 4.3-1.2 7.5-5.4 7.5-10.4V5.8L12 2.5Z"
      fill="#F59E0B"
      stroke="#92400E"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path d="M12 7.5v5.2" stroke="#7F1D1D" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="12" cy="16" r="1.4" fill="#DC2626" />
  </svg>
);


