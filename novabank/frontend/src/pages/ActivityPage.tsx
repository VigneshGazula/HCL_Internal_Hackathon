import React, { useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { novaBankApi } from '../lib/api';
import type { AuditEntry } from '../types/api';

export const ActivityPage: React.FC = () => {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    novaBankApi
      .getActivityHistory()
      .then(setEntries)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Activity className="h-5 w-5 text-navy-900 dark:text-gold-400" />
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Account Activity</h1>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
        {loading ? (
          <p className="text-sm text-slate-500">Loading activity...</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-slate-500">No activity recorded yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">{entry.action}</span>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{entry.details}</p>
                </div>
                <span className="text-xs text-slate-400">{new Date(entry.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};
