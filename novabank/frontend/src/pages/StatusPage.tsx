import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileWarning,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { formatCardDisplay, formatUsd, statusLookupSchema, type StatusLookupValues } from '../lib/validation';
import { ApiError, novaBankApi } from '../lib/api';
import type { ApplicationStatusResponse, RevealedCredentialsResponse } from '../types/api';
import { CardVisual } from '../components/CardVisual';
import { useToast } from '../context/ToastContext';

export const StatusPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [statusData, setStatusData] = useState<ApplicationStatusResponse | null>(null);
  const [revealed, setRevealed] = useState<RevealedCredentialsResponse | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [lastCredentials, setLastCredentials] = useState<StatusLookupValues | null>(null);
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StatusLookupValues>({
    resolver: zodResolver(statusLookupSchema),
    defaultValues: {
      applicationId: searchParams.get('applicationId') ?? '',
      identityDocNumber: '',
    },
  });

  const fetchStatus = async (values: StatusLookupValues) => {
    setLookupError(null);
    setLoading(true);
    try {
      const data = await novaBankApi.lookupStatus(values.applicationId, values.identityDocNumber);
      setStatusData(data);
      setLastCredentials(values);
    } catch (err) {
      setStatusData(null);
      const message = err instanceof ApiError ? err.message : 'Unable to check status right now.';
      setLookupError(message);
      showToast(message, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Auto-poll while evaluation is still pending
  useEffect(() => {
    if (!statusData || !lastCredentials) return;
    if (statusData.status === 'APPROVED' || statusData.status === 'DOCUMENTS_REQUIRED') return;

    const timer = window.setInterval(() => {
      novaBankApi
        .lookupStatus(lastCredentials.applicationId, lastCredentials.identityDocNumber)
        .then(setStatusData)
        .catch(() => {});
    }, 2000);
    return () => window.clearInterval(timer);
  }, [statusData, lastCredentials]);

  const handleReveal = async () => {
    if (!lastCredentials) return;
    setRevealing(true);
    try {
      const creds = await novaBankApi.revealCredentials(
        lastCredentials.applicationId,
        lastCredentials.identityDocNumber,
      );
      setRevealed(creds);
      setStatusData((prev) =>
        prev ? { ...prev, credentialsAvailable: false, credentialsRevealed: true } : prev,
      );
      showToast('Card credentials revealed. Save them now — they will only be shown once.', 'info');
    } catch (err) {
      const message = err instanceof ApiError ? err.message : 'Unable to reveal credentials.';
      showToast(message, 'error');
    } finally {
      setRevealing(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
          Application Status
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Verify your Application ID and identity document number to view progress and claim your card.
        </p>
      </div>

      <form onSubmit={handleSubmit(fetchStatus)} className="surface-card space-y-4 p-6" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="applicationId" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
              Application ID
            </label>
            <input
              id="applicationId"
              {...register('applicationId')}
              className="input-field font-mono text-xs"
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            />
            {errors.applicationId && (
              <p className="mt-1 text-xs text-rose-600" role="alert">{errors.applicationId.message}</p>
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
            />
            {errors.identityDocNumber && (
              <p className="mt-1 text-xs text-rose-600" role="alert">{errors.identityDocNumber.message}</p>
            )}
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          Check Status
        </button>
      </form>

      {lookupError && (
        <div role="alert" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{lookupError}</span>
        </div>
      )}

      {!statusData && !lookupError && (
        <div className="surface-card p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          Enter your details above to view your live application timeline.
        </div>
      )}

      {statusData && (
        <div className="space-y-6">
          <div className="surface-card space-y-6 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Applicant: {statusData.applicantName} ({statusData.maskedIdentity})
                </p>
                <h2 className="mt-1 text-xl font-bold text-navy-900 dark:text-white">
                  Status:{' '}
                  <span
                    data-testid="application-status-badge"
                    className={
                      statusData.status === 'APPROVED'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : statusData.status === 'DOCUMENTS_REQUIRED'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-indigo-600 dark:text-gold-400'
                    }
                  >
                    {statusData.status.replace(/_/g, ' ')}
                  </span>
                </h2>
              </div>
              {statusData.creditScore !== null && (
                <div className="rounded-xl bg-slate-100 px-4 py-2 text-right dark:bg-navy-800">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Credit Score
                  </p>
                  <p className="text-lg font-extrabold text-navy-900 dark:text-gold-400">
                    {statusData.creditScore}
                  </p>
                </div>
              )}
            </div>

            {/* Timeline */}
            <ol className="grid gap-3 sm:grid-cols-4">
              {statusData.timeline.map((step) => (
                <li
                  key={step.key}
                  className={`rounded-xl border p-3 text-xs ${
                    step.state === 'COMPLETED'
                      ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                      : step.state === 'CURRENT'
                        ? 'border-indigo-300 bg-indigo-50/70 dark:border-gold-500/50 dark:bg-indigo-950/40'
                        : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-navy-800/40'
                  }`}
                >
                  <div className="flex items-center gap-1.5 font-semibold">
                    {step.state === 'COMPLETED' ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    ) : step.state === 'CURRENT' ? (
                      <Loader2 className="h-4 w-4 animate-spin text-indigo-600 dark:text-gold-400" />
                    ) : (
                      <Clock className="h-4 w-4 text-slate-400" />
                    )}
                    <span>{step.label}</span>
                  </div>
                </li>
              ))}
            </ol>

            {statusData.status === 'DOCUMENTS_REQUIRED' && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100">
                <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">Additional documents required</p>
                  <p className="mt-1 text-xs opacity-90">{statusData.decisionReason}</p>
                </div>
              </div>
            )}

            {statusData.status === 'APPROVED' && (
              <div className="space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-semibold text-navy-900 dark:text-white">
                    Approved Tier: <span className="text-gold-600 dark:text-gold-400">{statusData.cardTier}</span>
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Limit: {statusData.creditLimitUsd ? formatUsd(statusData.creditLimitUsd) : '—'}
                  </span>
                </div>

                {statusData.credentialsAvailable && !revealed && (
                  <div className="space-y-3 rounded-xl border border-gold-500/40 bg-gold-500/10 p-4">
                    <div className="flex items-start gap-2.5 text-sm text-navy-900 dark:text-gold-300">
                      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                      <p>
                        Your card number and temporary 4-digit PIN can be revealed <strong>only once</strong>.
                        Make sure you are ready to copy them before clicking reveal.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleReveal}
                      disabled={revealing}
                      className="btn-primary"
                    >
                      {revealing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                      Reveal Card &amp; First-Time PIN
                    </button>
                  </div>
                )}

                {revealed && (
                  <div className="space-y-4 animate-reveal-flip" data-testid="revealed-card-panel">
                    <CardVisual
                      tier={revealed.cardTier}
                      cardNumber={revealed.cardNumber}
                      holderName={statusData.applicantName}
                      expiry={`${String(revealed.expiryMonth).padStart(2, '0')}/${String(revealed.expiryYear).slice(-2)}`}
                    />
                    <div className="grid gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm dark:border-emerald-800 dark:bg-emerald-950/40 sm:grid-cols-2">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          Card Number (One-Time)
                        </p>
                        <p data-testid="revealed-card-number" className="mt-1 font-mono font-bold text-slate-900 dark:text-white">
                          {formatCardDisplay(revealed.cardNumber)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                          First-Time PIN (One-Time)
                        </p>
                        <p data-testid="revealed-first-pin" className="mt-1 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                          {revealed.firstTimePin}
                        </p>
                      </div>
                    </div>
                    <Link to="/activate" className="btn-primary">
                      Proceed to First Login &amp; Set PIN
                    </Link>
                  </div>
                )}

                {!revealed && statusData.credentialsRevealed && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-700 dark:bg-navy-800 dark:text-slate-300">
                    Credentials for card <strong>{statusData.maskedCardNumber}</strong> have already been revealed once and are permanently hidden for your security.{' '}
                    <Link to="/activate" className="font-semibold text-indigo-700 underline dark:text-gold-400">
                      Set your PIN →
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
