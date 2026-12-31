import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Activity, Bell, CreditCard, FileText, HelpCircle, User } from 'lucide-react';

const LINKS = [
  { to: '/dashboard/applications', label: 'My Applications', icon: FileText },
  { to: '/dashboard/cards', label: 'My Cards', icon: CreditCard },
  { to: '/dashboard/profile', label: 'Profile', icon: User },
  { to: '/dashboard/activity', label: 'Activity', icon: Activity },
  { to: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { to: '/dashboard/support', label: 'Support & FAQ', icon: HelpCircle },
];

export const DashboardLayout: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex gap-2 overflow-x-auto border-b border-slate-200 pb-3 dark:border-slate-800">
        {LINKS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                isActive
                  ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-navy-900 dark:text-slate-300 dark:hover:bg-navy-800'
              }`
            }
          >
            <item.icon className="h-4 w-4" />
            {item.label}
          </NavLink>
        ))}
      </div>
      <Outlet />
    </div>
  );
};
