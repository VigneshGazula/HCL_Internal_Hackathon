import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Check, Loader2, Lock, X } from 'lucide-react';
import {
  isRepeatedPin,
  isSequentialPin,
  pinChangeSchema,
  type PinChangeFormValues,
} from '../lib/validation';
import { ApiError, novaBankApi } from '../lib/api';
import { useToast } from '../context/ToastContext';

export const ActivatePage: React.FC = () => {
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<PinChangeFormValues>({
    resolver: zodResolver(pinChangeSchema),
    mode: 'onTouched',
  });

  const oldPin = watch('firstTimePin') ?? '';
  const newPin = watch('newPin') ?? '';
  const confirmPin = watch('confirmPin') ?? '';

  const rules = [
    { label: 'Exactly 4 numeric digits', ok: /^\d{4}$/.test(newPin) },
    { label: 'Different from first-time PIN', ok: newPin.length === 4 && newPin !== oldPin },
    { label: 'Not repeated digits (e.g. 1111)', ok: newPin.length === 4 && !isRepeatedPin(newPin) },
    { label: 'Not sequential (e.g. 1234, 9876)', ok: newPin.length === 4 && !isSequentialPin(newPin) },
    { label: 'Matches confirm PIN', ok: newPin.length === 4 && newPin === confirmPin },
  ];

  const onSubmit = async (values: PinChangeFormValues) => {
    setServerError(null);
    setSubmitting(true);
    try {
      const response = await novaBankApi.changeFirstTimePin(values);
      showToast('PIN updated and card activated!', 'success');
      navigate('/activate/success', { state: response });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(err.message);
        if (err.code === 'CARD_LOCKED') {
          setIsLocked(true);
        }
        showToast(err.message, 'error');
      } else {
        setServerError('Unable to update PIN right now. Please try again.');
        showToast('PIN update failed', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-6 animate-fade-up">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
          First Login &amp; PIN Setup
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Verify your card details and replace your temporary first-time PIN to activate your card.
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          data-testid="pin-error-banner"
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
            isLocked
              ? 'border-rose-400 bg-rose-100 font-medium text-rose-950 dark:border-rose-700 dark:bg-rose-950 dark:text-rose-100'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="surface-card space-y-5 p-6 sm:p-8" noValidate>
        <div>
          <label htmlFor="cardNumber" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
            Card Number
          </label>
          <input
            id="cardNumber"
            {...register('cardNumber')}
            className="input-field font-mono"
            placeholder="4539 1234 5678 9012"
            disabled={isLocked}
          />
          {errors.cardNumber && (
            <p className="mt-1 text-xs text-rose-600" role="alert">{errors.cardNumber.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="firstTimePin" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              First-Time PIN
            </label>
            <input
              id="firstTimePin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              {...register('firstTimePin')}
              className="input-field font-mono tracking-widest"
              placeholder="••••"
              disabled={isLocked}
            />
            {errors.firstTimePin && (
              <p className="mt-1 text-xs text-rose-600" role="alert">{errors.firstTimePin.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="identityDocNumber" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Identity Document Number
            </label>
            <input
              id="identityDocNumber"
              {...register('identityDocNumber')}
              className="input-field"
              placeholder="P98765432"
              disabled={isLocked}
            />
            {errors.identityDocNumber && (
              <p className="mt-1 text-xs text-rose-600" role="alert">{errors.identityDocNumber.message}</p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="newPin" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              New PIN
            </label>
            <input
              id="newPin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              {...register('newPin')}
              className="input-field font-mono tracking-widest"
              placeholder="••••"
              disabled={isLocked}
            />
            {errors.newPin && (
              <p className="mt-1 text-xs text-rose-600" role="alert">{errors.newPin.message}</p>
            )}
          </div>
          <div>
            <label htmlFor="confirmPin" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Confirm New PIN
            </label>
            <input
              id="confirmPin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              {...register('confirmPin')}
              className="input-field font-mono tracking-widest"
              placeholder="••••"
              disabled={isLocked}
            />
            {errors.confirmPin && (
              <p className="mt-1 text-xs text-rose-600" role="alert">{errors.confirmPin.message}</p>
            )}
          </div>
        </div>

        <ul className="space-y-1.5 rounded-xl bg-slate-50 p-4 text-xs dark:bg-navy-800/70">
          {rules.map((rule) => (
            <li
              key={rule.label}
              className={`flex items-center gap-2 ${
                rule.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {rule.ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
              <span>{rule.label}</span>
            </li>
          ))}
        </ul>

        <button type="submit" disabled={submitting || isLocked} className="btn-primary w-full">
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
          {isLocked ? 'Card Locked' : 'Activate Card & Update PIN'}
        </button>
      </form>
    </div>
  );
};
