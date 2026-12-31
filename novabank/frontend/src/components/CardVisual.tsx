import React from 'react';
import { Wifi } from 'lucide-react';
import { formatCardDisplay, formatUsd } from '../lib/validation';

interface CardVisualProps {
  tier: 'PLATINUM' | 'GOLD' | 'VISA' | string;
  limitUsd?: number | null;
  cardNumber?: string;
  holderName?: string;
  expiry?: string;
  className?: string;
}

export const CardVisual: React.FC<CardVisualProps> = ({
  tier,
  limitUsd,
  cardNumber = '4539 •••• •••• ••••',
  holderName = 'NOVABANK MEMBER',
  expiry = '12/30',
  className = '',
}) => {
  const normalized = tier.toUpperCase();
  const palette =
    normalized === 'PLATINUM'
      ? 'from-navy-950 via-navy-800 to-indigo-900 border-gold-500/40'
      : normalized === 'GOLD'
        ? 'from-slate-900 via-amber-950/90 to-navy-900 border-gold-400/50'
        : 'from-indigo-900 via-indigo-800 to-navy-900 border-indigo-400/30';

  const displayNumber = cardNumber.includes('•') ? cardNumber : formatCardDisplay(cardNumber);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-br p-6 text-white shadow-card ${palette} ${className}`}
    >
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-gold-500/15 blur-2xl" />
      <div className="flex items-center justify-between">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-400">
            NovaBank
          </span>
          <h3 className="text-lg font-bold tracking-wide">{normalized}</h3>
        </div>
        <Wifi className="h-5 w-5 rotate-90 text-slate-300/80" />
      </div>

      <div className="mt-8 font-mono text-lg tracking-[0.14em] text-white sm:text-xl">
        {displayNumber}
      </div>

      <div className="mt-6 flex items-end justify-between text-xs">
        <div>
          <p className="text-[10px] uppercase tracking-wider text-slate-400">Cardholder</p>
          <p className="mt-0.5 font-semibold uppercase tracking-wide">{holderName}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            {limitUsd ? 'Credit Limit' : 'Expires'}
          </p>
          <p className="mt-0.5 font-semibold text-gold-300">
            {limitUsd ? formatUsd(limitUsd) : expiry}
          </p>
        </div>
      </div>
    </div>
  );
};
