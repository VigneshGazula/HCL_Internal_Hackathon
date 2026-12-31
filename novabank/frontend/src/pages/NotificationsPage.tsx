import React, { useEffect, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { novaBankApi } from '../lib/api';
import type { NotificationItem } from '../types/api';

export const NotificationsPage: React.FC = () => {
  const [items, setItems] = useState<NotificationItem[]>([]);

  const load = () => {
    novaBankApi.getNotifications().then(setItems).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id: string) => {
    await novaBankApi.markNotificationRead(id);
    load();
  };

  const markAllRead = async () => {
    await novaBankApi.markAllNotificationsRead();
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-navy-900 dark:text-gold-400" />
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Notifications</h1>
        </div>
        {items.some((i) => !i.read) && (
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
          >
            <CheckCheck className="h-4 w-4" />
            Mark all read
          </button>
        )}
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-navy-900">
            You have no notifications yet.
          </div>
        ) : (
          items.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 rounded-2xl border p-4 ${
                n.read
                  ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900'
                  : 'border-navy-900/30 bg-navy-900/5 dark:border-gold-500/40 dark:bg-gold-500/10'
              }`}
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">{n.category}</span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</h3>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                <span className="mt-1 block text-[11px] text-slate-400">{new Date(n.createdAt).toLocaleString()}</span>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() => markRead(n.id)}
                  className="shrink-0 rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
                >
                  Mark read
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
