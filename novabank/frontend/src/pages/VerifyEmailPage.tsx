import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ApiError, novaBankApi } from '../lib/api';

export const VerifyEmailPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Verifying your email...');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setMessage('Missing verification token.');
      return;
    }
    novaBankApi
      .verifyEmail(token)
      .then((res) => {
        setStatus('success');
        setMessage(res.message);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(err instanceof ApiError ? err.message : 'Verification failed.');
      });
  }, [token]);

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-navy-900">
      <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Email Verification</h1>
      <p
        className={`mt-4 text-sm ${
          status === 'error' ? 'text-rose-600' : status === 'success' ? 'text-emerald-600' : 'text-slate-600'
        }`}
      >
        {message}
      </p>
      {status !== 'loading' && (
        <Link
          to="/login"
          className="mt-6 inline-block rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
        >
          Continue to Login
        </Link>
      )}
    </div>
  );
};
