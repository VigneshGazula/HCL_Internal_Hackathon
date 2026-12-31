import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Eye,
  EyeOff,
  FileUp,
  FileWarning,
  KeyRound,
  Loader2,
  Sparkles,
} from 'lucide-react'
import { formatCardNumber } from '../api/auth.ts'
import { CreditCardVisual } from '../components/CreditCardVisual.tsx'
import { PortalLayout } from '../components/PortalLayout.tsx'
import { useToast } from '../components/ToastContext.tsx'
import { useAuth } from '../context/AuthContext.tsx'
import {
  useBanking,
  type ApplicationSubmission,
  type CreditApplicationRecord,
  type DocumentType,
  type EmploymentStatus,
} from '../context/BankingContext.tsx'

type WizardStep = 1 | 2 | 3 | 'evaluating' | 'decision'

const SAMPLE_PROFILES: Array<{
  label: string
  badge: string
  patch: Partial<ApplicationSubmission>
}> = [
  {
    label: 'Platinum Path',
    badge: 'Score 500',
    patch: {
      dateOfBirth: '1994-05-12',
      employmentStatus: 'EMPLOYED',
      employerName: 'Vertex Global Systems',
      occupation: 'Engineering Lead',
      annualSalary: 245000,
      salaryCurrency: 'USD',
      existingCreditCardCount: 1,
      documentType: 'PASSPORT',
      documentNumber: 'P7849201',
    },
  },
  {
    label: 'Gold Path',
    badge: 'Score 300',
    patch: {
      dateOfBirth: '1992-08-21',
      employmentStatus: 'EMPLOYED',
      employerName: 'Horizon Cloud Labs',
      occupation: 'Product Manager',
      annualSalary: 110000,
      salaryCurrency: 'USD',
      existingCreditCardCount: 2,
      documentType: 'NATIONAL_ID',
      documentNumber: 'NID904812',
    },
  },
  {
    label: 'Visa Path',
    badge: 'Score 150',
    patch: {
      dateOfBirth: '1998-02-17',
      employmentStatus: 'EMPLOYED',
      employerName: 'Atlas FinTech',
      occupation: 'Software Engineer',
      annualSalary: 85000,
      salaryCurrency: 'USD',
      existingCreditCardCount: 0,
      documentType: 'PAN',
      documentNumber: 'ABCDE1234F',
    },
  },
  {
    label: 'Docs Required',
    badge: 'Score 50',
    patch: {
      dateOfBirth: '2001-11-04',
      employmentStatus: 'SELF_EMPLOYED',
      employerName: 'Independent Studio',
      occupation: 'Designer',
      annualSalary: 38000,
      salaryCurrency: 'USD',
      existingCreditCardCount: 0,
      documentType: 'DRIVERS_LICENSE',
      documentNumber: 'DL442908',
    },
  },
]

export function ApplyCardPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { submitApplication, saveApplicationForLater, submitAdditionalDocuments } =
    useBanking()
  const { showToast } = useToast()

  const [extraDocType, setExtraDocType] = useState('Income Proof')
  const [extraDocFile, setExtraDocFile] = useState('')
  const [extraDocNote, setExtraDocNote] = useState('')
  const [extraDocError, setExtraDocError] = useState<string | null>(null)

  const [step, setStep] = useState<WizardStep>(1)
  const [form, setForm] = useState<ApplicationSubmission>({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    phoneNumber: user?.mobileNumber ?? '',
    dateOfBirth: '1996-01-15',
    address: user?.address ?? '',
    employmentStatus: 'EMPLOYED',
    employerName: '',
    occupation: '',
    annualSalary: 95000,
    salaryCurrency: 'USD',
    existingCreditCardCount: 0,
    documentType: 'PASSPORT',
    documentNumber: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [result, setResult] = useState<CreditApplicationRecord | null>(null)
  const [showFullNumber, setShowFullNumber] = useState(false)
  const [showDefaultPin, setShowDefaultPin] = useState(true)

  const update = <K extends keyof ApplicationSubmission>(
    key: K,
    val: ApplicationSubmission[K],
  ) => {
    setForm((prev) => ({ ...prev, [key]: val }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
  }

  const applySample = (patch: Partial<ApplicationSubmission>, label: string) => {
    setForm((prev) => ({ ...prev, ...patch }))
    setErrors({})
    showToast(`Loaded "${label}" sample applicant.`, 'info')
  }

  const validateStep1 = () => {
    const next: Record<string, string> = {}
    if (form.firstName.trim().length < 1 || form.firstName.trim().length > 100) {
      next.firstName = 'Required (1–100 chars).'
    }
    if (form.lastName.trim().length < 1 || form.lastName.trim().length > 100) {
      next.lastName = 'Required (1–100 chars).'
    }
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Valid email required.'
    }
    if (!/^[+]?[0-9\-()\s]{7,25}$/.test(form.phoneNumber.trim())) {
      next.phoneNumber = 'Invalid phone format.'
    }
    if (form.dateOfBirth && new Date(form.dateOfBirth) >= new Date()) {
      next.dateOfBirth = 'Date of birth must be in the past.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const validateStep2 = () => {
    const next: Record<string, string> = {}
    if (!Number.isFinite(form.annualSalary) || form.annualSalary < 0) {
      next.annualSalary = 'Must not be negative.'
    }
    if (!/^[A-Z]{3}$/.test(form.salaryCurrency.trim().toUpperCase())) {
      next.salaryCurrency = 'Use 3-letter ISO code (e.g. USD).'
    }
    if (!Number.isInteger(form.existingCreditCardCount) || form.existingCreditCardCount < 0) {
      next.existingCreditCardCount = 'Enter 0 or more.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const validateStep3 = () => {
    const next: Record<string, string> = {}
    const doc = form.documentNumber.trim()
    if (doc.length < 4 || doc.length > 50) {
      next.documentNumber = 'Must be 4–50 characters.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleNext = () => {
    if (step === 1 && validateStep1()) setStep(2)
    else if (step === 2 && validateStep2()) setStep(3)
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!validateStep3()) return

    setStep('evaluating')
    window.setTimeout(() => {
      const record = submitApplication({
        ...form,
        salaryCurrency: form.salaryCurrency.trim().toUpperCase(),
        documentNumber: form.documentNumber.trim().toUpperCase(),
      })
      setResult(record)
      setStep('decision')
      showToast(
        record.decision === 'APPROVED'
          ? `Approved for ${record.card?.cardType} card!`
          : 'Additional documents requested (Score 50).',
        record.decision === 'APPROVED' ? 'success' : 'info',
      )
    }, 1050)
  }

  const copyText = (value: string, label: string) => {
    navigator.clipboard?.writeText(value).catch(() => {})
    showToast(`${label} copied.`, 'success')
  }

  return (
    <PortalLayout>
      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/15 pb-5">
          <div>
            <p className="text-[10.5px] font-semibold tracking-[0.2em] text-white/50 uppercase">
              Flow 1 → Flow 3
            </p>
            <h1 className="mt-1.5 text-[clamp(1.9rem,4vw,2.7rem)] leading-[0.95] font-extrabold tracking-[-0.04em] text-white uppercase">
              Apply For <span className="text-[#E8631A]">A Card.</span>
            </h1>
          </div>

          {typeof step === 'number' && (
            <div className="flex flex-wrap gap-1.5">
              {SAMPLE_PROFILES.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => applySample(sample.patch, sample.label)}
                  className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-[#0B1422] px-2.5 py-1.5 text-[11px] font-semibold text-white/80 transition-colors hover:border-[#E8631A] hover:text-white"
                >
                  <Sparkles className="h-3 w-3 text-[#E8631A]" />
                  {sample.badge}
                </button>
              ))}
            </div>
          )}
        </div>

        {typeof step === 'number' && (
          <div className="mt-5 flex gap-6 border-b border-white/15 text-[11px] font-bold tracking-[0.12em] uppercase">
            {[
              { n: 1, title: '01 Customer' },
              { n: 2, title: '02 Employment' },
              { n: 3, title: '03 Identity' },
            ].map((s) => (
              <span
                key={s.n}
                className={`pb-3 ${
                  step === s.n
                    ? 'border-b-2 border-[#E8631A] text-white'
                    : step > s.n
                      ? 'text-white/80'
                      : 'text-white/35'
                }`}
              >
                {s.title}
              </span>
            ))}
          </div>
        )}

        {typeof step === 'number' && (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="animate-panel-in mt-6 rounded-2xl border border-white/12 bg-[#0B1422] p-6 sm:p-8"
          >
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-white">
                  Basic Customer Information
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      First Name
                    </label>
                    <input
                      type="text"
                      value={form.firstName}
                      onChange={(e) => update('firstName', e.target.value)}
                      className={`bz-input ${errors.firstName ? 'bz-input-error' : ''}`}
                    />
                    {errors.firstName && (
                      <p className="mt-1 text-xs text-[#E8631A]">{errors.firstName}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Last Name
                    </label>
                    <input
                      type="text"
                      value={form.lastName}
                      onChange={(e) => update('lastName', e.target.value)}
                      className={`bz-input ${errors.lastName ? 'bz-input-error' : ''}`}
                    />
                    {errors.lastName && (
                      <p className="mt-1 text-xs text-[#E8631A]">{errors.lastName}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Email
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                      className={`bz-input ${errors.email ? 'bz-input-error' : ''}`}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-[#E8631A]">{errors.email}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={form.phoneNumber}
                      onChange={(e) => update('phoneNumber', e.target.value)}
                      className={`bz-input ${errors.phoneNumber ? 'bz-input-error' : ''}`}
                    />
                    {errors.phoneNumber && (
                      <p className="mt-1 text-xs text-[#E8631A]">{errors.phoneNumber}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Date of Birth
                    </label>
                    <input
                      type="date"
                      value={form.dateOfBirth}
                      onChange={(e) => update('dateOfBirth', e.target.value)}
                      className={`bz-input ${errors.dateOfBirth ? 'bz-input-error' : ''}`}
                    />
                    {errors.dateOfBirth && (
                      <p className="mt-1 text-xs text-[#E8631A]">{errors.dateOfBirth}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Address
                    </label>
                    <input
                      type="text"
                      value={form.address}
                      onChange={(e) => update('address', e.target.value)}
                      className="bz-input"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-base font-bold text-white">
                  Employment Details &amp; Existing Cards
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Employment Status
                    </label>
                    <select
                      value={form.employmentStatus}
                      onChange={(e) =>
                        update('employmentStatus', e.target.value as EmploymentStatus)
                      }
                      className="bz-input"
                    >
                      <option value="EMPLOYED">Employed</option>
                      <option value="SELF_EMPLOYED">Self-Employed</option>
                      <option value="UNEMPLOYED">Unemployed</option>
                      <option value="RETIRED">Retired</option>
                      <option value="STUDENT">Student</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Employer Name
                    </label>
                    <input
                      type="text"
                      placeholder="Atlas FinTech"
                      value={form.employerName}
                      onChange={(e) => update('employerName', e.target.value)}
                      className="bz-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Occupation
                    </label>
                    <input
                      type="text"
                      placeholder="Software Engineer"
                      value={form.occupation}
                      onChange={(e) => update('occupation', e.target.value)}
                      className="bz-input"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Existing Credit Card Count
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={form.existingCreditCardCount}
                      onChange={(e) =>
                        update('existingCreditCardCount', Number(e.target.value))
                      }
                      className={`bz-input tabular-nums ${errors.existingCreditCardCount ? 'bz-input-error' : ''}`}
                    />
                    {errors.existingCreditCardCount && (
                      <p className="mt-1 text-xs text-[#E8631A]">
                        {errors.existingCreditCardCount}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Annual Salary
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={form.annualSalary}
                      onChange={(e) => update('annualSalary', Number(e.target.value))}
                      className={`bz-input tabular-nums ${errors.annualSalary ? 'bz-input-error' : ''}`}
                    />
                    {errors.annualSalary && (
                      <p className="mt-1 text-xs text-[#E8631A]">{errors.annualSalary}</p>
                    )}
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Salary Currency (ISO 3-letter)
                    </label>
                    <input
                      type="text"
                      maxLength={3}
                      value={form.salaryCurrency}
                      onChange={(e) =>
                        update('salaryCurrency', e.target.value.toUpperCase())
                      }
                      className={`bz-input uppercase ${errors.salaryCurrency ? 'bz-input-error' : ''}`}
                    />
                    {errors.salaryCurrency && (
                      <p className="mt-1 text-xs text-[#E8631A]">{errors.salaryCurrency}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-5">
                <h2 className="text-base font-bold text-white">
                  Identity Document &amp; Review
                </h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Document Type
                    </label>
                    <select
                      value={form.documentType}
                      onChange={(e) =>
                        update('documentType', e.target.value as DocumentType)
                      }
                      className="bz-input"
                    >
                      <option value="PASSPORT">Passport</option>
                      <option value="NATIONAL_ID">National ID</option>
                      <option value="DRIVERS_LICENSE">Driver&apos;s License</option>
                      <option value="PAN">PAN</option>
                      <option value="SSN">SSN</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold tracking-[0.06em] text-white/70 uppercase">
                      Document Number
                    </label>
                    <input
                      type="text"
                      placeholder="P7849201"
                      value={form.documentNumber}
                      onChange={(e) =>
                        update('documentNumber', e.target.value.toUpperCase())
                      }
                      className={`bz-input font-mono ${errors.documentNumber ? 'bz-input-error' : ''}`}
                    />
                    {errors.documentNumber && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-[#E8631A]">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {errors.documentNumber}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-white/45">
                      Same type &amp; number are required during Flow 4 PIN setup.
                    </p>
                  </div>
                </div>

                <div className="grid gap-3 border-t border-white/12 pt-4 text-xs sm:grid-cols-3">
                  <div>
                    <span className="text-white/50">Applicant:</span>{' '}
                    <strong className="text-white">
                      {form.firstName} {form.lastName}
                    </strong>
                  </div>
                  <div>
                    <span className="text-white/50">Salary:</span>{' '}
                    <strong className="tabular-nums text-white">
                      {form.annualSalary.toLocaleString('en-US')} {form.salaryCurrency}
                    </strong>
                  </div>
                  <div>
                    <span className="text-white/50">Existing cards:</span>{' '}
                    <strong className="tabular-nums text-white">
                      {form.existingCreditCardCount}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-7 flex items-center justify-between border-t border-white/12 pt-5">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((prev) => (prev === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 disabled:opacity-35"
              >
                <ChevronLeft className="h-4 w-4" />
                Back
              </button>

              {step < 3 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 rounded-md bg-white px-6 py-2.5 text-sm font-semibold text-[#0F1B2D] hover:bg-[#F7F7F5]"
                >
                  Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-md bg-[#E8631A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#C95212]"
                >
                  Submit &amp; Evaluate
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        )}

        {step === 'evaluating' && (
          <div className="animate-panel-in mt-6 rounded-2xl border border-white/12 bg-[#0B1422] p-12 text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-[#E8631A]" />
            <h2 className="mt-4 text-xl font-bold text-white">
              Evaluating Credit Rating…
            </h2>
            <p className="mt-2 text-sm text-white/60">
              Checking existing score and applying Flow 2 rating rules.
            </p>
          </div>
        )}

        {step === 'decision' && result && (
          <div className="mt-6">
            {result.decision === 'APPROVED' && result.card ? (
              <div className="animate-approve-pop relative overflow-hidden rounded-2xl border border-[#34D399]/35 bg-[#0B1422] p-6 shadow-2xl sm:p-8">
                <div
                  className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-[110px]"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(52,211,153,0.22) 0%, transparent 70%)',
                  }}
                  aria-hidden="true"
                />
                <div className="relative grid items-center gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-6">
                    <div className="inline-flex items-center gap-2.5">
                      <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#0E7A4D]/25 text-[#34D399]">
                        <span className="animate-approve-ring absolute inset-0 rounded-full border border-[#34D399]/60" />
                        <CheckCircle2 className="h-4 w-4" />
                      </span>
                      <span className="text-xs font-bold tracking-[0.12em] text-[#34D399] uppercase">
                        Application Approved
                      </span>
                    </div>
                    <h2 className="mt-3 text-2xl font-extrabold text-white">
                      Zenith {result.card.cardType} Issued
                    </h2>
                    <p className="mt-2 text-sm text-white/65">
                      Score{' '}
                      <strong className="tabular-nums text-white">
                        {result.creditScore}
                      </strong>{' '}
                      ({result.scoreReason}) · Limit{' '}
                      <strong className="tabular-nums text-white">
                        {result.card.creditLimitUsd.toLocaleString('en-US')} USD
                      </strong>
                    </p>

                    <div className="mt-5 space-y-2.5 border-t border-b border-white/12 py-4 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-white/55">Card Number</span>
                        <div className="flex items-center gap-1.5">
                          <code className="tabular-nums font-bold text-white">
                            {showFullNumber
                              ? formatCardNumber(result.card.cardNumber)
                              : `4532 •••• •••• ${result.card.cardNumber.slice(-4)}`}
                          </code>
                          <button
                            type="button"
                            onClick={() => setShowFullNumber((p) => !p)}
                            className="p-1 text-white/55 hover:text-white"
                          >
                            {showFullNumber ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyText(result.card!.cardNumber, 'Card number')}
                            className="p-1 text-white/55 hover:text-white"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-white/55">Default First-Time PIN</span>
                        <div className="flex items-center gap-1.5">
                          <code className="tabular-nums font-extrabold text-[#E8631A]">
                            {showDefaultPin ? result.card.defaultPin : '••••'}
                          </code>
                          <button
                            type="button"
                            onClick={() => setShowDefaultPin((p) => !p)}
                            className="p-1 text-white/55 hover:text-white"
                          >
                            {showDefaultPin ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-white/55">Identity Document</span>
                        <code className="font-mono font-bold text-white">
                          {result.submission.documentType} ·{' '}
                          {result.submission.documentNumber}
                        </code>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <Link
                        to="/activate-pin"
                        className="inline-flex items-center gap-2 rounded-md bg-[#E8631A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C95212]"
                      >
                        <KeyRound className="h-4 w-4" />
                        Proceed to PIN Setup
                      </Link>
                      <Link
                        to="/dashboard"
                        className="rounded-md border border-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                      >
                        Dashboard
                      </Link>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <CreditCardVisual
                      variant={
                        result.card.cardType === 'PLATINUM'
                          ? 'platinum'
                          : result.card.cardType === 'GOLD'
                            ? 'gold'
                            : 'visa'
                      }
                      maskedNumber={
                        showFullNumber
                          ? formatCardNumber(result.card.cardNumber)
                          : `4532  ••••  ••••  ${result.card.cardNumber.slice(-4)}`
                      }
                      cardholderLabel={`${result.submission.firstName} ${result.submission.lastName}`.toUpperCase()}
                      tierLabel={result.card.cardType}
                      interactive
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="animate-reject-shake relative overflow-hidden rounded-2xl border border-[#E8631A]/45 bg-[#0B1422] p-6 shadow-2xl sm:p-8">
                <div
                  className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full blur-[110px]"
                  style={{
                    background:
                      'radial-gradient(circle, rgba(232,99,26,0.22) 0%, transparent 70%)',
                  }}
                  aria-hidden="true"
                />

                <div className="relative">
                  <div className="inline-flex items-center gap-2.5">
                    <span className="relative flex h-7 w-7 items-center justify-center rounded-full bg-[#E8631A]/20 text-[#E8631A]">
                      <span className="animate-approve-ring absolute inset-0 rounded-full border border-[#E8631A]/50" />
                      <FileWarning className="h-4 w-4" />
                    </span>
                    <span className="text-xs font-bold tracking-[0.12em] text-[#FFB380] uppercase">
                      Not Approved Yet · Additional Documents Required
                    </span>
                  </div>

                  <h2 className="mt-3 text-2xl font-extrabold text-white">
                    Credit Score: {result.creditScore}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm text-white/65">
                    Because your evaluated score is{' '}
                    <strong className="text-white">{result.creditScore}</strong>{' '}
                    ({result.scoreReason}), we need additional supporting
                    documents before issuing a card. You can upload them now or
                    keep this application on <strong className="text-white">Later View</strong>.
                  </p>

                  {/* Additional Document Submission Form */}
                  <div className="mt-6 rounded-2xl border border-white/12 bg-white/[0.03] p-5">
                    <h3 className="text-xs font-bold tracking-[0.12em] text-white uppercase">
                      Submit Additional Supporting Document
                    </h3>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="extra-doc-type"
                          className="mb-1.5 block text-[11px] font-semibold text-white/65 uppercase"
                        >
                          Document Type
                        </label>
                        <select
                          id="extra-doc-type"
                          value={extraDocType}
                          onChange={(e) => setExtraDocType(e.target.value)}
                          className="w-full rounded-lg border border-white/15 bg-[#0F1B2D] px-3 py-2.5 text-sm text-white outline-none focus:border-[#E8631A]"
                        >
                          <option value="Income Proof">Income Proof / Payslip</option>
                          <option value="Bank Statement">3-Month Bank Statement</option>
                          <option value="Tax Return">Income Tax Return (ITR)</option>
                          <option value="Employment Letter">Employer Verification Letter</option>
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="extra-doc-file"
                          className="mb-1.5 block text-[11px] font-semibold text-white/65 uppercase"
                        >
                          Upload File or Reference
                        </label>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-2.5 text-xs font-semibold text-white hover:border-[#E8631A]">
                            <FileUp className="h-3.5 w-3.5 text-[#E8631A]" />
                            Choose File
                            <input
                              type="file"
                              className="hidden"
                              onChange={(e: ChangeEvent<HTMLInputElement>) => {
                                const file = e.target.files?.[0]
                                if (file) {
                                  setExtraDocFile(file.name)
                                  setExtraDocError(null)
                                }
                              }}
                            />
                          </label>
                          <input
                            id="extra-doc-file"
                            type="text"
                            placeholder="e.g. payslip_dec.pdf"
                            value={extraDocFile}
                            onChange={(e) => {
                              setExtraDocFile(e.target.value)
                              setExtraDocError(null)
                            }}
                            className="w-full rounded-lg border border-white/15 bg-[#0F1B2D] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#E8631A]"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <label
                        htmlFor="extra-doc-note"
                        className="mb-1.5 block text-[11px] font-semibold text-white/65 uppercase"
                      >
                        Additional Note (Optional)
                      </label>
                      <input
                        id="extra-doc-note"
                        type="text"
                        placeholder="e.g. Updated salary slip with bonus"
                        value={extraDocNote}
                        onChange={(e) => setExtraDocNote(e.target.value)}
                        className="w-full rounded-lg border border-white/15 bg-[#0F1B2D] px-3 py-2 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#E8631A]"
                      />
                    </div>

                    {extraDocError && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#FCA5A5]">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {extraDocError}
                      </p>
                    )}

                    <div className="mt-5 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          if (!extraDocFile.trim()) {
                            setExtraDocError(
                              'Please choose a file or enter a document reference.',
                            )
                            return
                          }
                          const updated = submitAdditionalDocuments(
                            result.referenceId,
                            {
                              docType: extraDocType,
                              fileName: extraDocFile.trim(),
                              referenceNote: extraDocNote.trim(),
                            },
                          )
                          if (updated) {
                            setResult(updated)
                            showToast(
                              'Additional document verified! Card approved.',
                              'success',
                            )
                          }
                        }}
                        className="inline-flex items-center gap-2 rounded-lg bg-[#E8631A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#C95212]"
                      >
                        <FileUp className="h-4 w-4" />
                        Submit Additional Documents
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          saveApplicationForLater(result.referenceId)
                          showToast(
                            'Application saved for later document upload.',
                            'info',
                          )
                          navigate('/cards')
                        }}
                        className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white hover:border-[#E8631A] hover:text-[#E8631A]"
                      >
                        <BookmarkCheck className="h-4 w-4" />
                        Keep on Later View
                      </button>

                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="rounded-lg border border-white/15 px-4 py-2.5 text-sm font-semibold text-white/75 hover:bg-white/10 hover:text-white"
                      >
                        Try Another Applicant
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </PortalLayout>
  )
}
