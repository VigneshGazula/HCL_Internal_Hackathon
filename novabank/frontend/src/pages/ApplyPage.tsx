import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2, CreditCard, Loader2 } from 'lucide-react';
import { applicationSchema, formatUsd, type ApplicationFormValues } from '../lib/validation';
import { ApiError, novaBankApi } from '../lib/api';
import { useToast } from '../context/ToastContext';
import { Card3DWrapper } from '../components/Card3DWrapper';
import type { CardTier } from '../types/api';

const STEPS = [
  { id: 0, title: 'Personal', fields: ['firstName', 'lastName', 'dateOfBirth', 'email', 'phone'] as const },
  { id: 1, title: 'Address', fields: ['addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'country'] as const },
  { id: 2, title: 'Employment', fields: ['employerName', 'employmentType', 'annualSalaryUsd', 'existingCreditCards'] as const },
  { id: 3, title: 'Identity & Review', fields: ['identityDocType', 'identityDocNumber'] as const },
];

export const ApplyPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialCard = (['VISA', 'GOLD', 'PLATINUM'].includes((searchParams.get('card') || '').toUpperCase())
    ? (searchParams.get('card') || '').toUpperCase()
    : 'VISA') as CardTier;

  const [step, setStep] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  const {
    register,
    trigger,
    handleSubmit,
    getValues,
    setValue,
    watch,
    setError,
    formState: { errors },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    mode: 'onTouched',
    defaultValues: {
      country: 'USA',
      employmentType: 'FULL_TIME',
      identityDocType: 'PASSPORT',
      existingCreditCards: 0,
      preferredCardTier: initialCard,
    },
  });

  const preferredTier = watch('preferredCardTier');

  useEffect(() => {
    novaBankApi
      .getProfile()
      .then((p) => {
        if (p.firstName) setValue('firstName', p.firstName);
        if (p.lastName) setValue('lastName', p.lastName);
        if (p.email) setValue('email', p.email);
        if (p.phone) setValue('phone', p.phone);
        if (p.dateOfBirth) setValue('dateOfBirth', p.dateOfBirth);
        if (p.addressLine1) setValue('addressLine1', p.addressLine1);
        if (p.addressLine2) setValue('addressLine2', p.addressLine2);
        if (p.city) setValue('city', p.city);
        if (p.state) setValue('state', p.state);
        if (p.postalCode) setValue('postalCode', p.postalCode);
        if (p.country) setValue('country', p.country);
        if (p.employerName) setValue('employerName', p.employerName);
        if (p.annualSalaryUsd) setValue('annualSalaryUsd', p.annualSalaryUsd);
      })
      .catch(() => {});
  }, [setValue]);

  const handleNext = async () => {
    const valid = await trigger([...STEPS[step].fields]);
    if (valid) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1));
    }
  };

  const onSubmit = async (values: ApplicationFormValues) => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const response = await novaBankApi.submitApplication(values);
      showToast('Application submitted successfully!', 'success');
      navigate(`/applications/submitted/${response.applicationId}`, {
        state: { submittedAt: response.submittedAt, status: response.status },
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setSubmitError(err.message);
        err.fieldErrors.forEach((fe) => {
          setError(fe.field as keyof ApplicationFormValues, { message: fe.message });
        });
        showToast(err.message, 'error');
      } else {
        setSubmitError('Unable to submit your application right now. Please try again.');
        showToast('Submission failed', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const progressPct = ((step + 1) / STEPS.length) * 100;
  const preview = getValues();

  const fieldError = (name: keyof ApplicationFormValues) =>
    errors[name] ? (
      <p className="mt-1 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
        {errors[name]?.message}
      </p>
    ) : null;

  return (
    <div className="mx-auto max-w-3xl space-y-6 animate-fade-up">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-navy-900 dark:text-white">
          Credit Card Application
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Choose your preferred card tier and complete all 4 steps for an instant credit evaluation.
        </p>
      </div>

      {/* Preferred Card Tier Selector with 3D Preview */}
      <div className="surface-card p-5">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <CreditCard className="h-4 w-4 text-navy-900 dark:text-gold-400" />
          Preferred Card Tier
        </div>
        <div className="grid items-center gap-6 md:grid-cols-12">
          <div className="space-y-2.5 md:col-span-6">
            {(['VISA', 'GOLD', 'PLATINUM'] as CardTier[]).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => setValue('preferredCardTier', tier)}
                className={`w-full rounded-xl border p-3.5 text-left transition ${
                  preferredTier === tier
                    ? 'border-navy-900 bg-navy-900/5 ring-2 ring-navy-900/20 dark:border-gold-400 dark:bg-gold-500/10'
                    : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                }`}
              >
                <div className="font-bold text-slate-900 dark:text-white">NovaBank {tier}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {tier === 'VISA' ? '$10,000 limit · Score 150+' : tier === 'GOLD' ? '$20,000 limit · Score 300+' : '$40,000 limit · Score 500'}
                </div>
              </button>
            ))}
          </div>
          <div className="md:col-span-6">
            <Card3DWrapper
              tier={preferredTier}
              size="sm"
              holderName={`${getValues('firstName') || 'NOVABANK'} ${getValues('lastName') || 'APPLICANT'}`.trim()}
              limitUsd={preferredTier === 'PLATINUM' ? 40000 : preferredTier === 'GOLD' ? 20000 : 10000}
            />
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="surface-card p-5">
        <div className="mb-3 flex items-center justify-between text-xs font-semibold">
          {STEPS.map((s, idx) => (
            <div
              key={s.id}
              className={`flex items-center gap-1.5 ${
                idx <= step ? 'text-navy-900 dark:text-gold-400' : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                  idx < step
                    ? 'bg-emerald-600 text-white'
                    : idx === step
                      ? 'bg-navy-900 text-white dark:bg-gold-500 dark:text-navy-950'
                      : 'bg-slate-200 text-slate-600 dark:bg-navy-800 dark:text-slate-400'
                }`}
              >
                {idx < step ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
              </span>
              <span className="hidden sm:inline">{s.title}</span>
            </div>
          ))}
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-700 to-gold-500 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="surface-card space-y-6 p-6 sm:p-8" noValidate>
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                First Name
              </label>
              <input id="firstName" {...register('firstName')} className="input-field" placeholder="Alex" />
              {fieldError('firstName')}
            </div>
            <div>
              <label htmlFor="lastName" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Last Name
              </label>
              <input id="lastName" {...register('lastName')} className="input-field" placeholder="Morgan" />
              {fieldError('lastName')}
            </div>
            <div>
              <label htmlFor="dateOfBirth" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Date of Birth
              </label>
              <input id="dateOfBirth" type="date" {...register('dateOfBirth')} className="input-field" />
              {fieldError('dateOfBirth')}
            </div>
            <div>
              <label htmlFor="phone" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Phone Number
              </label>
              <input id="phone" {...register('phone')} className="input-field" placeholder="+1 555 201 8899" />
              {fieldError('phone')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="email" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Email Address
              </label>
              <input id="email" type="email" {...register('email')} className="input-field" placeholder="alex.morgan@example.com" />
              {fieldError('email')}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="addressLine1" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Address Line 1
              </label>
              <input id="addressLine1" {...register('addressLine1')} className="input-field" placeholder="100 Harbor Way" />
              {fieldError('addressLine1')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="addressLine2" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Address Line 2 (Optional)
              </label>
              <input id="addressLine2" {...register('addressLine2')} className="input-field" placeholder="Apt 12B" />
            </div>
            <div>
              <label htmlFor="city" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                City
              </label>
              <input id="city" {...register('city')} className="input-field" placeholder="New York" />
              {fieldError('city')}
            </div>
            <div>
              <label htmlFor="state" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                State / Province
              </label>
              <input id="state" {...register('state')} className="input-field" placeholder="NY" />
              {fieldError('state')}
            </div>
            <div>
              <label htmlFor="postalCode" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Postal Code
              </label>
              <input id="postalCode" {...register('postalCode')} className="input-field" placeholder="10001" />
              {fieldError('postalCode')}
            </div>
            <div>
              <label htmlFor="country" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Country
              </label>
              <input id="country" {...register('country')} className="input-field" placeholder="USA" />
              {fieldError('country')}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="employerName" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Employer Name
              </label>
              <input id="employerName" {...register('employerName')} className="input-field" placeholder="Acme Financial" />
              {fieldError('employerName')}
            </div>
            <div>
              <label htmlFor="employmentType" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Employment Type
              </label>
              <select id="employmentType" {...register('employmentType')} className="input-field">
                <option value="FULL_TIME">Full-Time</option>
                <option value="PART_TIME">Part-Time</option>
                <option value="SELF_EMPLOYED">Self-Employed</option>
                <option value="CONTRACT">Contract</option>
                <option value="RETIRED">Retired</option>
                <option value="UNEMPLOYED">Unemployed</option>
              </select>
              {fieldError('employmentType')}
            </div>
            <div>
              <label htmlFor="existingCreditCards" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Existing Credit Cards
              </label>
              <input id="existingCreditCards" type="number" min={0} max={50} {...register('existingCreditCards')} className="input-field" />
              {fieldError('existingCreditCards')}
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="annualSalaryUsd" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                Annual Salary (USD)
              </label>
              <input id="annualSalaryUsd" type="number" step="0.01" min={0} {...register('annualSalaryUsd')} className="input-field" placeholder="125000" />
              {fieldError('annualSalaryUsd')}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="identityDocType" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Identity Document Type
                </label>
                <select id="identityDocType" {...register('identityDocType')} className="input-field">
                  <option value="PASSPORT">Passport</option>
                  <option value="NATIONAL_ID">National ID</option>
                  <option value="DRIVERS_LICENSE">Driver&apos;s License</option>
                  <option value="SSN">SSN</option>
                </select>
                {fieldError('identityDocType')}
              </div>
              <div>
                <label htmlFor="identityDocNumber" className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  Identity Document Number
                </label>
                <input id="identityDocNumber" {...register('identityDocNumber')} className="input-field" placeholder="P98765432" />
                {fieldError('identityDocNumber')}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-700 dark:bg-navy-800/70">
              <h3 className="font-semibold text-navy-900 dark:text-white">Application Summary</h3>
              <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Applicant</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">
                    {preview.firstName} {preview.lastName}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">{preview.email}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Annual Salary</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">
                    {formatUsd(Number(preview.annualSalaryUsd || 0))}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Existing Cards</dt>
                  <dd className="font-medium text-slate-900 dark:text-slate-100">
                    {preview.existingCreditCards}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-200 pt-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || submitting}
            className="btn-secondary"
          >
            <ArrowLeft className="h-4 w-4" /> Back
          </button>

          {step < STEPS.length - 1 ? (
            <button type="button" onClick={handleNext} className="btn-primary">
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  Submit Application <CheckCircle2 className="h-4 w-4" />
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
