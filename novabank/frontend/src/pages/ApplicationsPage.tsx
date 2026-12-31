import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Eye, FileUp, Plus, RefreshCw, Search, ShieldAlert, XCircle } from 'lucide-react';
import { ApiError, novaBankApi } from '../lib/api';
import { formatUsd } from '../lib/validation';
import { useToast } from '../context/ToastContext';
import { ReauthModal } from '../components/ReauthModal';
import type { ApplicationStatusResponse, RevealedCredentialsResponse } from '../types/api';

export const ApplicationsPage: React.FC = () => {
  const { showToast } = useToast();
  const [apps, setApps] = useState<ApplicationStatusResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ApplicationStatusResponse | null>(null);

  const [revealDocNumber, setRevealDocNumber] = useState('');
  const [revealed, setRevealed] = useState<RevealedCredentialsResponse | null>(null);
  const [reauthOpen, setReauthOpen] = useState(false);

  const [docType, setDocType] = useState('PAY_STUB');
  const [docDesc, setDocDesc] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await novaBankApi.getMyApplications({
        status: statusFilter,
        cardTier: tierFilter,
        search,
      });
      setApps(data);
      if (selected) {
        const updated = data.find((a) => a.applicationId === selected.applicationId);
        if (updated) setSelected(updated);
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load applications', 'error');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, tierFilter, search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    load();
  }, [load]);

  const handleOfferResponse = async (appId: string, accepted: boolean) => {
    try {
      await novaBankApi.respondToOffer(appId, accepted);
      showToast(accepted ? 'Counter-offer accepted! Issuing your card...' : 'Counter-offer declined.', 'success');
      setTimeout(load, 1000);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to respond to offer', 'error');
    }
  };

  const handleSubmitDocs = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await novaBankApi.submitDocuments(selected.applicationId, {
        docType,
        description: docDesc,
        fileName: `${docType.toLowerCase()}.pdf`,
      });
      showToast('Documents submitted for admin review', 'success');
      setDocDesc('');
      load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to submit documents', 'error');
    }
  };

  const performReveal = async () => {
    if (!selected) return;
    try {
      const creds = await novaBankApi.revealCredentials(selected.applicationId, revealDocNumber);
      setRevealed(creds);
      setReauthOpen(false);
      showToast('Credentials revealed. Save them now — this cannot be viewed again!', 'success');
      load();
    } catch (err) {
      setReauthOpen(false);
      showToast(err instanceof ApiError ? err.message : 'Failed to reveal credentials', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">My Applications</h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Track your credit evaluations, respond to counter-offers, and reveal approved card credentials.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-navy-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            to="/apply"
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
          >
            <Plus className="h-4 w-4" />
            New Application
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-navy-900 sm:grid-cols-3">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by ID or tier..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        >
          <option value="ALL">All Statuses</option>
          <option value="CREDIT_CHECK_PENDING">Credit Check Pending</option>
          <option value="OFFER_PENDING">Offer Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="DOCUMENTS_REQUIRED">Documents Required</option>
          <option value="DECLINED_BY_USER">Declined</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <select
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
        >
          <option value="ALL">All Card Tiers</option>
          <option value="VISA">VISA</option>
          <option value="GOLD">GOLD</option>
          <option value="PLATINUM">PLATINUM</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-navy-900">
          Loading applications...
        </div>
      ) : apps.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-navy-900">
          <p className="text-sm text-slate-600 dark:text-slate-400">No applications found yet.</p>
          <Link to="/apply" className="mt-4 inline-block rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white">
            Apply for Your First Card
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {apps.map((app) => (
            <div
              key={app.applicationId}
              className={`rounded-2xl border bg-white p-5 shadow-sm transition dark:bg-navy-900 ${
                selected?.applicationId === app.applicationId
                  ? 'border-navy-900 ring-2 ring-navy-900/15 dark:border-gold-400'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs text-slate-500">{app.applicationId}</span>
                  <h3 className="mt-0.5 text-base font-bold text-slate-900 dark:text-white">
                    {app.cardTier || app.preferredCardTier || 'VISA'} Card
                  </h3>
                  <p className="text-xs text-slate-500">
                    Applied {new Date(app.createdAt).toLocaleDateString()} · Score: {app.creditScore ?? 'Pending'}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-800 dark:bg-navy-800 dark:text-gold-300">
                  {app.status}
                </span>
              </div>

              {app.decisionReason && (
                <p className="mt-3 text-xs text-slate-600 dark:text-slate-300">{app.decisionReason}</p>
              )}

              {/* Timeline */}
              <div className="mt-4 grid grid-cols-4 gap-1.5">
                {app.timeline.map((step) => (
                  <div
                    key={step.key}
                    className={`rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold ${
                      step.state === 'COMPLETED'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : step.state === 'CURRENT'
                          ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
                          : 'bg-slate-100 text-slate-500 dark:bg-navy-950 dark:text-slate-500'
                    }`}
                  >
                    {step.label}
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {app.status === 'OFFER_PENDING' && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleOfferResponse(app.applicationId, true)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept {app.offeredCardTier}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOfferResponse(app.applicationId, false)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelected(app);
                    setRevealed(null);
                    setRevealDocNumber('');
                  }}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-navy-800"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Detail Panel */}
      {selected && (
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-navy-900">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Application Detail · {selected.cardTier || selected.preferredCardTier}
            </h2>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs font-semibold text-slate-500 hover:underline"
            >
              Close
            </button>
          </div>
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div><span className="text-slate-500">Status:</span> <strong>{selected.status}</strong></div>
            <div><span className="text-slate-500">Credit Score:</span> <strong>{selected.creditScore ?? 'Pending'}</strong></div>
            <div><span className="text-slate-500">Limit:</span> <strong>{selected.creditLimitUsd ? formatUsd(selected.creditLimitUsd) : '—'}</strong></div>
          </div>

          {selected.credentialsAvailable && !revealed && (
            <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-900 dark:text-emerald-200">
                <Eye className="h-4 w-4" />
                One-Time Card Credential Reveal
              </h3>
              <p className="mt-1 text-xs text-emerald-800 dark:text-emerald-300">
                Enter your identity document number and confirm your password to reveal your card number and first-time PIN once.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <input
                  value={revealDocNumber}
                  onChange={(e) => setRevealDocNumber(e.target.value)}
                  placeholder="Identity document number"
                  className="rounded-xl border border-emerald-300 bg-white px-3 py-2 text-sm dark:border-emerald-800 dark:bg-navy-950 dark:text-white"
                />
                <button
                  type="button"
                  disabled={!revealDocNumber.trim()}
                  onClick={() => setReauthOpen(true)}
                  className="rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
                >
                  Reveal Card &amp; PIN Once
                </button>
              </div>
            </div>
          )}

          {revealed && (
            <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-5 dark:border-amber-800 dark:bg-amber-950/40">
              <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Save Your Credentials Now (Shown Only Once)
              </h3>
              <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                <div>Card Number: <strong className="font-mono">{revealed.cardNumber}</strong></div>
                <div>First-Time PIN: <strong className="font-mono">{revealed.firstTimePin}</strong></div>
                <div>Expiry: <strong>{String(revealed.expiryMonth).padStart(2, '0')}/{revealed.expiryYear}</strong></div>
                <div>Limit: <strong>{formatUsd(revealed.creditLimitUsd)}</strong></div>
              </div>
              <Link
                to="/activate"
                state={{ cardNumber: revealed.cardNumber }}
                className="mt-4 inline-block rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white"
              >
                Activate Card &amp; Set New PIN
              </Link>
            </div>
          )}

          {selected.status === 'DOCUMENTS_REQUIRED' && (
            <form onSubmit={handleSubmitDocs} className="mt-5 space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-slate-700">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <ShieldAlert className="h-4 w-4 text-amber-500" />
                Submit Verification Documents
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                >
                  <option value="PAY_STUB">Recent Pay Stub</option>
                  <option value="TAX_RETURN">Tax Return</option>
                  <option value="BANK_STATEMENT">Bank Statement</option>
                  <option value="GOVERNMENT_ID">Government ID</option>
                </select>
                <input
                  required
                  value={docDesc}
                  onChange={(e) => setDocDesc(e.target.value)}
                  placeholder="Document notes / reference"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
              >
                <FileUp className="h-3.5 w-3.5" />
                Submit for Review
              </button>
            </form>
          )}
        </div>
      )}

      <ReauthModal
        open={reauthOpen}
        title="Confirm Password to Reveal Card"
        description="Re-enter your password before viewing your one-time card number and temporary PIN."
        onVerified={performReveal}
        onCancel={() => setReauthOpen(false)}
      />
    </div>
  );
};
