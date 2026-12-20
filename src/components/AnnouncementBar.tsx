import React from 'react';
import { Megaphone } from 'lucide-react';
import { AppLanguage, StoreSettings } from '../types';
import { getLocalizedAnnouncement } from '../utils/localize';

interface AnnouncementBarProps {
  settings: StoreSettings;
  lang: AppLanguage;
}

export const AnnouncementBar: React.FC<AnnouncementBarProps> = ({ settings, lang }) => {
  if (settings.announcementEnabled === false) return null;
  const text = getLocalizedAnnouncement(settings, lang);
  if (!text) return null;

  return (
    <div
      className="marquee-bar relative w-full overflow-hidden border-b border-[#F97316]/30 bg-[#0B1E38] text-white"
      role="region"
      aria-label={lang === 'en' ? 'Store announcements' : 'স্টোর ঘোষণা'}
    >
      <div className="flex min-h-[42px] items-center">
        <span className="z-10 flex min-h-[42px] shrink-0 items-center gap-1.5 bg-[#F97316] px-3 py-2 text-[11px] font-black tracking-wide text-white uppercase shadow-sm sm:px-4 sm:text-xs">
          <Megaphone className="h-4 w-4 shrink-0" />
          <span className="hidden sm:inline">{lang === 'en' ? 'Highlights' : 'হাইলাইটস'}</span>
        </span>
        <div className="min-w-0 flex-1 overflow-hidden py-2">
          <div className="marquee-track flex w-max items-center whitespace-nowrap">
            <span className="px-8 text-base font-bold tracking-wide text-white sm:text-lg">
              {text}
            </span>
            <span className="text-lg font-black text-[#F97316]" aria-hidden="true">•</span>
            <span className="px-8 text-base font-bold tracking-wide text-white sm:text-lg" aria-hidden="true">
              {text}
            </span>
            <span className="text-lg font-black text-[#F97316]" aria-hidden="true">•</span>
          </div>
        </div>
      </div>
    </div>
  );
};
