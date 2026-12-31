import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, novaBankApi } from '../lib/api';
import { resetPasswordSchema } from '../lib/validation';

export const ResetPasswordPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [done, setDone] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<{ token: string; newPassword: string; confirmPassword: string }>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { token: searchParams.get('token') || '' },
  });

  const onSubmit = async (values: { token: string; newPassword: string; confirmPassword: string }) => {
    setServerError(null);
    try {
      const res = await novaBankApi.resetPassword(values);
      setDone(res.message);
    } catch (err) {
      setServerError(err instanceof ApiError ? err.message : 'Unable to reset password');
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-navy-900">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Reset Password</h1>
      {done ? (
        <div className="mt-4 space-y-4">
          <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{done}</p>
          <Link to="/login" className="inline-block rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white">
            Sign In
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          {serverError && <p className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{serverError}</p>}
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Token</label>
            <input
              {...register('token')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
            {errors.token && <p className="mt-1 text-xs text-rose-600">{errors.token.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">New Password</label>
            <input
              type="password"
              {...register('newPassword')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
            {errors.newPassword && <p className="mt-1 text-xs text-rose-600">{errors.newPassword.message}</p>}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Confirm Password</label>
            <input
              type="password"
              {...register('confirmPassword')}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
            />
            {errors.confirmPassword && <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword.message}</p>}
          </div>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50 dark:bg-gold-500 dark:text-navy-950"
          >
            {isSubmitting ? 'Resetting...' : 'Reset Password'}
          </button>
        </form>
      )}
    </div>
  );
};
