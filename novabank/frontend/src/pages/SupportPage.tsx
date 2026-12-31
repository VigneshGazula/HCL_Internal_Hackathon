import React, { useEffect, useState } from 'react';
import { HelpCircle, MessageSquarePlus } from 'lucide-react';
import { ApiError, novaBankApi } from '../lib/api';
import { useToast } from '../context/ToastContext';
import type { SupportTicket } from '../types/api';

export const SupportPage: React.FC = () => {
  const { showToast } = useToast();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('CARDS');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const load = () => {
    novaBankApi.getMyTickets().then(setTickets).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await novaBankApi.createTicket({ subject, category, message });
      showToast('Support ticket submitted', 'success');
      setSubject('');
      setMessage('');
      load();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to create ticket', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <div className="flex items-center gap-2">
          <MessageSquarePlus className="h-5 w-5 text-navy-900 dark:text-gold-400" />
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">Open a Support Ticket</h1>
        </div>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Subject</label>
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
              placeholder="e.g., Question about my statement"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            >
              <option value="CARDS">Card Controls &amp; PIN</option>
              <option value="APPLICATIONS">Applications &amp; Eligibility</option>
              <option value="BILLING">Billing &amp; Rewards</option>
              <option value="SECURITY">Security &amp; Account</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Message</label>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-gold-500 dark:text-navy-950"
          >
            {submitting ? 'Submitting...' : 'Submit Ticket'}
          </button>
        </form>
      </div>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-navy-900 dark:text-gold-400" />
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">My Support Tickets</h2>
        </div>
        {tickets.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-navy-900">
            No support tickets yet.
          </div>
        ) : (
          tickets.map((t) => (
            <div key={t.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-slate-900 dark:text-white">{t.subject}</h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold dark:bg-navy-800">{t.status}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
              {t.adminReply && (
                <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <strong>NovaBank Reply:</strong> {t.adminReply}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
