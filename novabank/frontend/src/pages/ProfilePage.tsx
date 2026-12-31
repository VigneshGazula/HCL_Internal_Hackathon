import React, { useEffect, useState } from 'react';
import { Bell, Camera, KeyRound, Laptop, LogOut, ShieldCheck, User } from 'lucide-react';
import { ApiError, novaBankApi } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ReauthModal } from '../components/ReauthModal';
import type { ActiveSession, LoginHistoryEntry, NotificationPreferences, UserProfile } from '../types/api';

export const ProfilePage: React.FC = () => {
  const { logoutAll, setUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [prefs, setPrefs] = useState<NotificationPreferences | null>(null);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryEntry[]>([]);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [reauthLogoutAll, setReauthLogoutAll] = useState(false);

  const load = async () => {
    try {
      const [p, np, sess, hist] = await Promise.all([
        novaBankApi.getProfile(),
        novaBankApi.getNotificationPreferences(),
        novaBankApi.getSessions(),
        novaBankApi.getLoginHistory(),
      ]);
      setProfile(p);
      setPrefs(np);
      setSessions(sess);
      setLoginHistory(hist);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load profile', 'error');
    }
  };

  useEffect(() => {
    load();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const updated = await novaBankApi.uploadPhoto(String(reader.result));
        setProfile(updated);
        setUser((prev) => (prev ? { ...prev, photoDataUrl: updated.photoDataUrl } : prev));
        showToast('Profile photo updated', 'success');
      } catch (err) {
        showToast(err instanceof ApiError ? err.message : 'Photo upload failed', 'error');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    try {
      const updated = await novaBankApi.updateProfile({
        firstName: profile.firstName,
        lastName: profile.lastName,
        phone: profile.phone ?? undefined,
        dateOfBirth: profile.dateOfBirth ?? undefined,
        addressLine1: profile.addressLine1 ?? undefined,
        addressLine2: profile.addressLine2 ?? undefined,
        city: profile.city ?? undefined,
        state: profile.state ?? undefined,
        postalCode: profile.postalCode ?? undefined,
        country: profile.country ?? undefined,
        employerName: profile.employerName ?? undefined,
        employmentType: profile.employmentType ?? undefined,
        annualSalaryUsd: profile.annualSalaryUsd ?? undefined,
      });
      setProfile(updated);
      showToast('Profile saved', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to save profile', 'error');
    }
  };

  if (!profile) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading profile...</div>;
  }

  const kycVerified = profile.kycStatus === 'VERIFIED';

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <div className="flex items-center gap-4">
          {profile.photoDataUrl ? (
            <img src={profile.photoDataUrl} alt="Avatar" className="h-16 w-16 rounded-2xl object-cover" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-900/10 text-navy-900 dark:bg-gold-500/20 dark:text-gold-400">
              <User className="h-8 w-8" />
            </div>
          )}
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {profile.firstName} {profile.lastName}
            </h1>
            <p className="text-sm text-slate-500">{profile.email}</p>
            <div className="mt-1 flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" />
                KYC: {profile.kycStatus}
              </span>
              {profile.maskedIdentityDoc && (
                <span className="text-slate-500">
                  {profile.identityDocType}: {profile.maskedIdentityDoc}
                </span>
              )}
            </div>
          </div>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200">
          <Camera className="h-4 w-4" />
          Upload Photo
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePhotoUpload} className="hidden" />
        </label>
      </div>

      {/* Edit Profile */}
      <form onSubmit={handleSaveProfile} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Personal, Address &amp; Employment</h2>
          {kycVerified && (
            <span className="text-xs font-medium text-amber-600">Verified identity fields are read-only</span>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">First Name</label>
            <input
              disabled={kycVerified}
              value={profile.firstName}
              onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Last Name</label>
            <input
              disabled={kycVerified}
              value={profile.lastName}
              onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Phone</label>
            <input
              value={profile.phone || ''}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Address Line 1</label>
            <input
              value={profile.addressLine1 || ''}
              onChange={(e) => setProfile({ ...profile, addressLine1: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">City</label>
            <input
              value={profile.city || ''}
              onChange={(e) => setProfile({ ...profile, city: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Employer</label>
            <input
              value={profile.employerName || ''}
              onChange={(e) => setProfile({ ...profile, employerName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
          </div>
        </div>
        <button type="submit" className="rounded-xl bg-navy-900 px-5 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950">
          Save Profile
        </button>
      </form>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Notification Preferences */}
        {prefs && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Bell className="h-4 w-4 text-navy-900 dark:text-gold-400" />
              Notification Preferences
            </h2>
            {(
              [
                ['emailEnabled', 'Email Notifications (via MailHog)'],
                ['inAppEnabled', 'In-App Notifications'],
                ['securityAlerts', 'Security & Login Alerts'],
                ['statementAlerts', 'Monthly Statement & Due Alerts'],
                ['marketingAlerts', 'Product Offers & Updates'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between text-sm">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={prefs[key]}
                  onChange={async (e) => {
                    const next = { ...prefs, [key]: e.target.checked };
                    setPrefs(next);
                    await novaBankApi.updateNotificationPreferences(next);
                    showToast('Preferences saved', 'success');
                  }}
                />
              </label>
            ))}
          </div>
        )}

        {/* Change Password */}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const res = await novaBankApi.changePassword({ currentPassword, newPassword, confirmPassword });
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
              showToast(res.message, 'success');
            } catch (err) {
              showToast(err instanceof ApiError ? err.message : 'Password change failed', 'error');
            }
          }}
          className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900"
        >
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
            <KeyRound className="h-4 w-4 text-navy-900 dark:text-gold-400" />
            Change Password
          </h2>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Current Password"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
          <input
            type="password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New Password"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
          <input
            type="password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm New Password"
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
          />
          <button type="submit" className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950">
            Update Password
          </button>
        </form>
      </div>

      {/* Active Sessions & Login History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Laptop className="h-4 w-4 text-navy-900 dark:text-gold-400" />
              Active Sessions
            </h2>
            <button
              type="button"
              onClick={() => setReauthLogoutAll(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout All Devices
            </button>
          </div>
          <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 py-2.5">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-white">
                    {s.ipAddress} {s.current && <span className="text-emerald-600">(Current)</span>}
                  </div>
                  <div className="max-w-xs truncate text-slate-500">{s.deviceInfo}</div>
                </div>
                {!s.current && (
                  <button
                    type="button"
                    onClick={async () => {
                      await novaBankApi.revokeSession(s.id);
                      load();
                    }}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    Revoke
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-navy-900">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">Login History</h2>
          <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
            {loginHistory.slice(0, 8).map((h) => (
              <li key={h.id} className="flex items-center justify-between py-2">
                <div>
                  <span className={`font-bold ${h.success ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {h.success ? 'SUCCESS' : `FAILED (${h.failureReason})`}
                  </span>
                  <div className="text-slate-500">{h.ipAddress}</div>
                </div>
                <span className="text-slate-400">{new Date(h.createdAt).toLocaleString()}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <ReauthModal
        open={reauthLogoutAll}
        title="Logout From All Devices"
        description="Confirm your password to revoke all active refresh sessions across every device."
        onVerified={async () => {
          setReauthLogoutAll(false);
          await logoutAll();
        }}
        onCancel={() => setReauthLogoutAll(false)}
      />
    </div>
  );
};
