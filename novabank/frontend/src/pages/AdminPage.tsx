import React, { useEffect, useState } from 'react';
import { Shield } from 'lucide-react';
import { ApiError, novaBankApi } from '../lib/api';
import { formatUsd } from '../lib/validation';
import { useToast } from '../context/ToastContext';
import type {
  ApplicationStatusResponse,
  AuditEntry,
  DocumentSubmission,
  LimitIncreaseRequest,
  SupportTicket,
} from '../types/api';

export const AdminPage: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'apps' | 'docs' | 'limits' | 'tickets' | 'audit'>('apps');
  const [apps, setApps] = useState<ApplicationStatusResponse[]>([]);
  const [docs, setDocs] = useState<DocumentSubmission[]>([]);
  const [limits, setLimits] = useState<LimitIncreaseRequest[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [audits, setAudits] = useState<AuditEntry[]>([]);
  const [replyText, setReplyText] = useState<Record<string, string>>({});

  const load = async () => {
    try {
      const [a, d, l, t, au] = await Promise.all([
        novaBankApi.adminGetApplications(),
        novaBankApi.adminGetDocumentSubmissions(),
        novaBankApi.adminGetLimitRequests(),
        novaBankApi.adminGetTickets(),
        novaBankApi.adminGetAuditLogs(),
      ]);
      setApps(a);
      setDocs(d);
      setLimits(l);
      setTickets(t);
      setAudits(au);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load admin data', 'error');
    }
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2.5">
        <Shield className="h-6 w-6 text-navy-900 dark:text-gold-400" />
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">NovaBank Admin Console</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ['apps', `Applications (${apps.length})`],
            ['docs', `Document Reviews (${docs.length})`],
            ['limits', `Limit Requests (${limits.length})`],
            ['tickets', `Support Tickets (${tickets.length})`],
            ['audit', `Audit Logs (${audits.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === key
                ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950'
                : 'bg-slate-100 text-slate-700 dark:bg-navy-900 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'apps' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-2 pr-4">Applicant</th>
                <th className="py-2 pr-4">Preferred / Issued</th>
                <th className="py-2 pr-4">Score</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {apps.map((a) => (
                <tr key={a.applicationId}>
                  <td className="py-2.5 pr-4 font-semibold">{a.applicantName} ({a.maskedIdentity})</td>
                  <td className="py-2.5 pr-4">{a.preferredCardTier || '—'} / {a.cardTier || '—'}</td>
                  <td className="py-2.5 pr-4">{a.creditScore ?? '—'}</td>
                  <td className="py-2.5 pr-4 font-bold">{a.status}</td>
                  <td className="py-2.5 text-slate-500">{new Date(a.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'docs' && (
        <div className="space-y-3">
          {docs.map((d) => (
            <div key={d.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <div className="text-sm">
                <div className="font-bold">{d.docType} · Status: {d.status}</div>
                <div className="text-xs text-slate-500">App: {d.applicationId} · {d.description}</div>
              </div>
              {d.status === 'PENDING' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await novaBankApi.adminReviewDocument(d.id, true, 'Documents verified by admin');
                      showToast('Document approved', 'success');
                      load();
                    }}
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await novaBankApi.adminReviewDocument(d.id, false, 'Documents insufficient');
                      showToast('Document rejected', 'success');
                      load();
                    }}
                    className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'limits' && (
        <div className="space-y-3">
          {limits.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <div className="text-sm">
                <div className="font-bold">
                  {formatUsd(l.currentLimitUsd)} → {formatUsd(l.requestedLimitUsd)} ({l.status})
                </div>
                <div className="text-xs text-slate-500">{l.reason}</div>
              </div>
              {l.status === 'PENDING' && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await novaBankApi.adminReviewLimitRequest(l.id, true, 'Approved by admin');
                      showToast('Limit increase approved', 'success');
                      load();
                    }}
                    className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await novaBankApi.adminReviewLimitRequest(l.id, false, 'Declined by admin');
                      showToast('Limit increase rejected', 'success');
                      load();
                    }}
                    className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {tickets.map((t) => (
            <div key={t.id} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <div className="flex items-center justify-between">
                <h3 className="font-bold">{t.subject}</h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold dark:bg-navy-800">{t.status}</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
              <div className="flex gap-2">
                <input
                  value={replyText[t.id] || ''}
                  onChange={(e) => setReplyText({ ...replyText, [t.id]: e.target.value })}
                  placeholder="Write admin reply..."
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await novaBankApi.adminReplyTicket(t.id, replyText[t.id] || 'Resolved', true);
                    showToast('Reply sent', 'success');
                    load();
                  }}
                  className="rounded-xl bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
                >
                  Reply &amp; Close
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'audit' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
          <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {audits.map((a) => (
              <li key={a.id} className="flex justify-between py-2">
                <span><strong>{a.action}</strong> — {a.details}</span>
                <span className="text-slate-400">{new Date(a.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
