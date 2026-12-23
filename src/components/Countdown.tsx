import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { DEADLINE_TIMESTAMP } from '../types/voting';

interface CountdownProps {
  onExpire?: () => void;
  compact?: boolean;
}

interface TimeLeft {
  expired: boolean;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeLeft(): TimeLeft {
  const diff = DEADLINE_TIMESTAMP - Date.now();
  if (diff <= 0) {
    return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return { expired: false, days, hours, minutes, seconds };
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export const Countdown: React.FC<CountdownProps> = ({ onExpire, compact = false }) => {
  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getTimeLeft());

  useEffect(() => {
    if (timeLeft.expired) {
      onExpire?.();
      return;
    }

    const timer = window.setInterval(() => {
      const next = getTimeLeft();
      setTimeLeft(next);
      if (next.expired) {
        window.clearInterval(timer);
        onExpire?.();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [timeLeft.expired, onExpire]);

  if (timeLeft.expired) {
    return (
      <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-300">
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span className="whitespace-nowrap">Prazo encerrado</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className="inline-flex items-center gap-2 text-xs text-slate-300">
        <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
        <span className="hidden whitespace-nowrap text-slate-400 sm:inline">
          Encerra em
        </span>
        <span className="font-mono font-semibold tabular-nums text-amber-300 whitespace-nowrap">
          {timeLeft.days}d {pad(timeLeft.hours)}h {pad(timeLeft.minutes)}m{' '}
          {pad(timeLeft.seconds)}s
        </span>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
      <span className="inline-flex items-center gap-1.5 text-slate-300">
        <Clock className="h-3.5 w-3.5 text-amber-400" />
        Encerra em 26/12/2026 às 23:59 (Brasília)
      </span>
      <span aria-hidden="true" className="hidden text-slate-600 sm:inline">
        ·
      </span>
      <span className="font-mono text-xs font-semibold tabular-nums text-amber-300">
        {timeLeft.days}d {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
      </span>
    </div>
  );
};
