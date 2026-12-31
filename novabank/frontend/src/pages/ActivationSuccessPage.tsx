import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Home } from 'lucide-react';
import type { FirstLoginPinChangeResponse } from '../types/api';

export const ActivationSuccessPage: React.FC = () => {
  const location = useLocation();
  const state = location.state as FirstLoginPinChangeResponse | null;

  return (
    <div className="mx-auto max-w-xl animate-fade-up">
      <div className="surface-card space-y-6 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
            Your Card Is Active
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            First login is complete and your new 4-digit PIN has been securely encrypted and saved.
          </p>
        </div>

        {state && (
          <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs dark:border-slate-700 dark:bg-navy-800 sm:grid-cols-3">
            <div>
              <p className="uppercase tracking-wider text-slate-500">Tier</p>
              <p className="mt-1 font-bold text-navy-900 dark:text-gold-400">{state.cardTier}</p>
            </div>
            <div>
              <p className="uppercase tracking-wider text-slate-500">Card</p>
              <p className="mt-1 font-mono font-bold text-navy-900 dark:text-white">
                •••• {state.cardLast4}
              </p>
            </div>
            <div>
              <p className="uppercase tracking-wider text-slate-500">Status</p>
              <p className="mt-1 font-bold text-emerald-600 dark:text-emerald-400">
                {state.status}
              </p>
            </div>
          </div>
        )}

        <div className="flex justify-center">
          <Link to="/" className="btn-primary">
            <Home className="h-4 w-4" /> Return to NovaBank Home
          </Link>
        </div>
      </div>
    </div>
  );
};
