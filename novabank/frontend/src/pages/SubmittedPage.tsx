import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircle2, Copy, ArrowRight } from 'lucide-react';
import { useToast } from '../context/ToastContext';

export const SubmittedPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { showToast } = useToast();

  const copyId = async () => {
    if (!id) return;
    await navigator.clipboard.writeText(id);
    showToast('Application ID copied to clipboard', 'success');
  };

  return (
    <div className="mx-auto max-w-xl animate-fade-up">
      <div className="surface-card space-y-6 p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
          <CheckCircle2 className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold text-navy-900 dark:text-white">
            Application Submitted
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your application is now in credit evaluation. Save this Application ID to track your status
            and reveal your card credentials once approved.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-navy-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Application ID
          </p>
          <div className="mt-2 flex items-center justify-center gap-2">
            <code
              data-testid="submitted-application-id"
              className="break-all font-mono text-sm font-bold text-navy-900 dark:text-gold-300"
            >
              {id}
            </code>
            <button
              type="button"
              onClick={copyId}
              className="rounded-lg border border-slate-300 p-1.5 text-slate-600 hover:bg-white dark:border-slate-600 dark:text-slate-300"
              aria-label="Copy Application ID"
            >
              <Copy className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <Link to={`/status?applicationId=${id ?? ''}`} className="btn-primary">
            Track Status <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/" className="btn-secondary">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};
