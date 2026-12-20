import React, { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { AppLanguage } from '../types';

interface CountdownTimerProps {
  expiresAt: number;
  lang: AppLanguage;
  compact?: boolean;
  onExpire?: () => void;
}

function formatFlashCountdown(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (days > 0) {
    return `${days}d : ${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`;
  }
  return `${pad(hours)}h : ${pad(minutes)}m : ${pad(seconds)}s`;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  expiresAt,
  lang,
  compact = false,
  onExpire,
}) => {
  const [remainingMs, setRemainingMs] = useState<number>(() => Math.max(0, expiresAt - Date.now()));
  const expiredNotifiedRef = useRef(false);
  const isBn = lang === 'bn';

  useEffect(() => {
    expiredNotifiedRef.current = false;
    const tick = () => {
      const next = Math.max(0, expiresAt - Date.now());
      setRemainingMs(next);
      if (next <= 0 && !expiredNotifiedRef.current) {
        expiredNotifiedRef.current = true;
        onExpire?.();
      }
    };
    tick();
    if (expiresAt <= Date.now()) return;
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, onExpire]);

  if (remainingMs <= 0) return null;

  const formatted = formatFlashCountdown(remainingMs);
  const prefix = isBn ? 'শেষ হবে' : 'Ends in';

  if (compact) {
    return (
      <div
        className="mt-1 flex items-center gap-1 rounded-md border border-[#F97316]/30 bg-[#FFF7ED] px-1.5 py-0.5 text-[9px] font-bold leading-tight text-[#C2410C] sm:text-[10px]"
        role="timer"
        aria-live="off"
      >
        <Clock className="h-2.5 w-2.5 shrink-0 text-[#F97316] sm:h-3 sm:w-3" />
        <span className="truncate">
          {prefix}{' '}
          <span className="font-mono font-extrabold tabular-nums text-[#0B1E38]">{formatted}</span>
        </span>
      </div>
    );
  }

  return (
    <div
      className="mt-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-[#F97316]/35 bg-[#FFF7ED] px-2.5 py-1.5 text-xs font-bold text-[#C2410C]"
      role="timer"
      aria-live="off"
    >
      <Clock className="h-3.5 w-3.5 shrink-0 text-[#F97316]" />
      <span>{prefix}</span>
      <span className="rounded bg-[#0B1E38] px-1.5 py-0.5 font-mono text-[11px] font-extrabold tracking-wide tabular-nums text-white">
        {formatted}
      </span>
    </div>
  );
};
