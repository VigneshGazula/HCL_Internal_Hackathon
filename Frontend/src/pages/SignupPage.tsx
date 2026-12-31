import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronLeft,
  Clock,
  Eye,
  EyeOff,
  Info,
  Loader2,
  MailCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { ApiError, authApi, type RegisterResponse } from '../api/auth.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { PinInput } from '../components/PinInput.tsx'
import { useToast } from '../components/ToastContext.tsx'
import { useAuth } from '../context/AuthContext.tsx'
import { useCountdown } from '../hooks/useCountdown.ts'

interface SignupForm {
  firstName: string
  lastName: string
  email: string
  accountNumber: string
  mobileNumber: string
  address: string
  password: string
  confirmPassword: string
}

type FieldErrors = Record<string, string>
type SignupStep = 'personal' | 'security' | 'verify'

/* Matches RegisterRequest.java exactly */
const NAME_REGEX = /^[A-Za-z\s'-]+$/
const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_+=-]).{8,72}$/
const MOBILE_REGEX = /^[+]?[0-9]{10,15}$/

const PASSWORD_CHECKS = [
  { label: '8–72 chars', test: (v: string) => v.length >= 8 && v.length <= 72 },
  { label: 'Uppercase', test: (v: string) => /[A-Z]/.test(v) },
  { label: 'Lowercase', test: (v: string) => /[a-z]/.test(v) },
  { label: 'Number', test: (v: string) => /\d/.test(v) },
  { label: 'Special', test: (v: string) => /[@$!%*?&#^()_+=-]/.test(v) },
]

export function SignupPage() {
  const navigate = useNavigate()
  const { setSession, enterDemoMode } = useAuth()
  const { showToast } = useToast()
  const countdown = useCountdown()

  const [step, setStep] = useState<SignupStep>('personal')
  const [form, setForm] = useState<SignupForm>({
    firstName: '',
    lastName: '',
    email: '',
    accountNumber: '',
    mobileNumber: '',
    address: '',
    password: '',
    confirmPassword: '',
  })
  const [registration, setRegistration] = useState<RegisterResponse | null>(null)
  const [emailOtp, setEmailOtp] = useState('')

  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const passedRules = PASSWORD_CHECKS.filter((r) => r.test(form.password)).length
  const stepNumber = step === 'personal' ? 1 : step === 'security' ? 2 : 3
  const progressPct = (stepNumber / 3) * 100

  const updateField = <K extends keyof SignupForm>(key: K, value: SignupForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[key]
        return next
      })
    }
    if (formError) setFormError(null)
  }

  const validatePersonal = () => {
    const next: FieldErrors = {}
    const first = form.firstName.trim()
    const last = form.lastName.trim()
    const email = form.email.trim()
    const mobile = form.mobileNumber.trim()

    if (first.length < 2 || first.length > 100 || !NAME_REGEX.test(first)) {
      next.firstName = "Use 2–100 chars (letters, spaces, -, or ')."
    }
    if (last.length < 1 || last.length > 100 || !NAME_REGEX.test(last)) {
      next.lastName = "Use 1–100 chars (letters, spaces, -, or ')."
    }
    if (!email || email.length > 100 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      next.email = 'Enter a valid email (max 100 chars).'
    }
    if (!MOBILE_REGEX.test(mobile)) {
      next.mobileNumber = 'Enter 10–15 digits (optional leading +).'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const validateSecurity = () => {
    const next: FieldErrors = {}
    const acct = form.accountNumber.trim()
    const addr = form.address.trim()

    if (!/^\d{11}$/.test(acct)) {
      next.accountNumber = 'Account number must be exactly 11 digits.'
    }
    if (addr.length < 5 || addr.length > 255) {
      next.address = 'Address must be 5–255 characters.'
    }
    if (!PASSWORD_REGEX.test(form.password)) {
      next.password = 'Use 8–72 chars with upper, lower, digit, and @$!%*?&#^()_+=-.'
    }
    if (form.confirmPassword !== form.password) {
      next.confirmPassword = 'Passwords do not match.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleContinuePersonal = () => {
    setFormError(null)
    if (validatePersonal()) setStep('security')
  }

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)
    if (!validateSecurity()) return

    setSubmitting(true)
    try {
      const result = await authApi.register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        accountNumber: form.accountNumber.trim(),
        mobileNumber: form.mobileNumber.trim(),
        address: form.address.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      setRegistration(result)
      setEmailOtp('')
      setErrors({})
      countdown.start(result.otpExpiresInMs || 600_000)
      setStep('verify')
      showToast(`Verification email sent! User ID: ${result.userId}.`, 'success')
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.body.validationErrors) {
          setErrors(err.body.validationErrors)
          const firstKeys = ['firstName', 'lastName', 'email', 'mobileNumber']
          if (firstKeys.some((k) => err.body.validationErrors?.[k])) {
            setStep('personal')
          }
        }
        setFormError(err.body.message)
      } else {
        setFormError('Unable to create account. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault()
    if (!registration) return
    setFormError(null)

    if (!/^\d{6}$/.test(emailOtp.trim())) {
      setErrors({ emailOtp: 'Enter all 6 digits of your email OTP.' })
      return
    }
    setErrors({})

    setSubmitting(true)
    try {
      const session = await authApi.verifyRegistration({
        userId: registration.userId,
        emailOtp: emailOtp.trim(),
      })
      setSession(session)
      showToast('Account verified! Welcome to Bank Zenith.', 'success')
      navigate('/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.body.validationErrors) setErrors(err.body.validationErrors)
        setFormError(err.body.message)
      } else {
        setFormError('Email OTP verification failed.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title={
        step === 'personal'
          ? 'Open an Account'
          : step === 'security'
            ? 'Account & Security'
            : 'Verify Your Email'
      }
      subtitle={
        step === 'personal'
          ? 'Quick 3-step onboarding to get your unique BZ User ID.'
          : step === 'security'
            ? 'Link your 11-digit account number and create a strong password.'
            : 'Enter the 6-digit OTP sent to your email address.'
      }
      panelHeading="Start your journey."
      panelDescription="Your account receives a server-generated BZXXXXXX User ID and activates once your email OTP is verified."
    >
      {/* Sleek 3-step progress stepper */}
      <div className="mb-4">
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E8631A] to-[#FF9B5C] shadow-[0_0_12px_rgba(232,99,26,0.7)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <div className="mt-2 flex justify-between text-[10px] font-bold tracking-[0.1em] uppercase">
          <span className={stepNumber >= 1 ? 'text-white' : 'text-white/35'}>
            01 Personal
          </span>
          <span className={stepNumber >= 2 ? 'text-white' : 'text-white/35'}>
            02 Security
          </span>
          <span className={stepNumber >= 3 ? 'text-[#E8631A]' : 'text-white/35'}>
            03 Verify OTP
          </span>
        </div>
      </div>

      {formError && (
        <div
          className="mb-3 flex items-start gap-2.5 rounded-lg border border-[#E8631A]/45 bg-[#E8631A]/15 px-3.5 py-2.5 text-xs font-medium text-white"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E8631A]" />
          <span>{formError}</span>
        </div>
      )}

      {/* STEP 1: Personal Details (2x2 grid keeps ALL CTAs comfortably above the fold!) */}
      {step === 'personal' && (
        <div key="personal" className="animate-panel-in space-y-3.5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-first-name"
                className="mb-1 block text-[10.5px] font-bold tracking-[0.06em] text-white/80 uppercase"
              >
                First Name
              </label>
              <input
                id="signup-first-name"
                type="text"
                placeholder="Aarav"
                value={form.firstName}
                onChange={(e) => updateField('firstName', e.target.value)}
                className={`bz-input ${errors.firstName ? 'bz-input-error' : ''}`}
              />
              {errors.firstName && (
                <p className="mt-1 text-xs text-[#FF9B5C]">{errors.firstName}</p>
              )}
            </div>
            <div>
              <label
                htmlFor="signup-last-name"
                className="mb-1 block text-[10.5px] font-bold tracking-[0.06em] text-white/80 uppercase"
              >
                Last Name
              </label>
              <input
                id="signup-last-name"
                type="text"
                placeholder="Sharma"
                value={form.lastName}
                onChange={(e) => updateField('lastName', e.target.value)}
                className={`bz-input ${errors.lastName ? 'bz-input-error' : ''}`}
              />
              {errors.lastName && (
                <p className="mt-1 text-xs text-[#FF9B5C]">{errors.lastName}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="mb-1 block text-[10.5px] font-bold tracking-[0.06em] text-white/80 uppercase"
              >
                Email Address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                placeholder="aarav@example.com"
                value={form.email}
                onChange={(e) => updateField('email', e.target.value)}
                className={`bz-input ${errors.email ? 'bz-input-error' : ''}`}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-[#FF9B5C]">{errors.email}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-mobile"
                className="mb-1 block text-[10.5px] font-bold tracking-[0.06em] text-white/80 uppercase"
              >
                Mobile Number
              </label>
              <input
                id="signup-mobile"
                type="tel"
                inputMode="tel"
                maxLength={16}
                placeholder="9876543210"
                value={form.mobileNumber}
                onChange={(e) =>
                  updateField('mobileNumber', e.target.value.replace(/[^\d+]/g, ''))
                }
                className={`bz-input tabular-nums ${errors.mobileNumber ? 'bz-input-error' : ''}`}
              />
              {errors.mobileNumber && (
                <p className="mt-1 text-xs text-[#FF9B5C]">{errors.mobileNumber}</p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleContinuePersonal}
            className="bz-btn-material mt-1 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm text-white"
          >
            Continue to Security
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              enterDemoMode()
              showToast('Entered UI Demo Mode.', 'info')
              navigate('/dashboard')
            }}
            className="bz-btn-secondary inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg px-5 py-2 text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#E8631A]" />
            Preview Full Portal Without Backend
          </button>

          <p className="pt-0.5 text-center text-xs text-white/65">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-white underline decoration-[#E8631A] decoration-2 underline-offset-4 hover:text-[#FF9B5C]"
            >
              Log in
            </Link>
          </p>
        </div>
      )}

      {/* STEP 2: Bank Account & Password */}
      {step === 'security' && (
        <form
          key="security"
          onSubmit={handleRegister}
          noValidate
          className="animate-panel-in space-y-4"
        >
          <div>
            <label
              htmlFor="signup-account"
              className="mb-1.5 block text-[11px] font-bold tracking-[0.06em] text-white/80 uppercase"
            >
              Account Number (11 digits)
            </label>
            <input
              id="signup-account"
              type="text"
              inputMode="numeric"
              maxLength={11}
              placeholder="12345678901"
              value={form.accountNumber}
              onChange={(e) =>
                updateField('accountNumber', e.target.value.replace(/\D/g, ''))
              }
              className={`bz-input tabular-nums tracking-[0.08em] ${
                errors.accountNumber ? 'bz-input-error' : ''
              }`}
            />
            {errors.accountNumber && (
              <p className="mt-1 text-xs text-[#FF9B5C]">{errors.accountNumber}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="signup-address"
              className="mb-1.5 block text-[11px] font-bold tracking-[0.06em] text-white/80 uppercase"
            >
              Residential Address
            </label>
            <textarea
              id="signup-address"
              rows={2}
              placeholder="123 MG Road, Bengaluru"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              className={`bz-input ${errors.address ? 'bz-input-error' : ''}`}
            />
            {errors.address && (
              <p className="mt-1 text-xs text-[#FF9B5C]">{errors.address}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="signup-password"
                className="mb-1.5 block text-[11px] font-bold tracking-[0.06em] text-white/80 uppercase"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="StrongPass@123"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  className={`bz-input pr-10 ${errors.password ? 'bz-input-error' : ''}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-white/55 hover:text-white"
                  aria-label="Toggle password"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-[#FF9B5C]">{errors.password}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="signup-confirm"
                className="mb-1.5 block text-[11px] font-bold tracking-[0.06em] text-white/80 uppercase"
              >
                Confirm Password
              </label>
              <input
                id="signup-confirm"
                type={showPassword ? 'text' : 'password'}
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) => updateField('confirmPassword', e.target.value)}
                className={`bz-input ${errors.confirmPassword ? 'bz-input-error' : ''}`}
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-[#FF9B5C]">{errors.confirmPassword}</p>
              )}
            </div>
          </div>

          {/* 5-segment tactile password strength bar */}
          <div className="rounded-xl border border-white/10 bg-[#0B1422]/80 p-3.5">
            <div className="flex gap-1.5">
              {[0, 1, 2, 3, 4].map((idx) => (
                <span
                  key={idx}
                  className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                    idx < passedRules
                      ? passedRules === 5
                        ? 'bg-gradient-to-r from-[#E8631A] to-[#FF9B5C]'
                        : 'bg-white/75'
                      : 'bg-white/12'
                  }`}
                />
              ))}
            </div>
            <div className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-[10.5px]">
              {PASSWORD_CHECKS.map((rule) => {
                const passed = rule.test(form.password)
                return (
                  <span
                    key={rule.label}
                    className={`inline-flex items-center gap-1 font-semibold ${
                      passed ? 'text-white' : 'text-white/40'
                    }`}
                  >
                    <Check
                      className={`h-3 w-3 ${passed ? 'text-[#E8631A]' : 'opacity-25'}`}
                    />
                    {rule.label}
                  </span>
                )
              })}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={() => setStep('personal')}
              className="bz-btn-secondary inline-flex items-center gap-1 rounded-lg px-4 py-3 text-xs"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="bz-btn-material inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm text-white disabled:opacity-65"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Creating Account…' : 'Create Account & Send OTP'}
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: Email OTP Verification */}
      {step === 'verify' && (
        <form
          key="verify"
          onSubmit={handleVerify}
          noValidate
          className="animate-panel-in space-y-5"
        >
          {registration && (
            <div className="rounded-xl border border-[#E8631A]/40 bg-[#0B1422] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.16em] text-[#FF9B5C] uppercase">
                    Your Login User ID (Save This)
                  </p>
                  <p className="font-wordmark tabular-nums mt-0.5 text-2xl font-extrabold tracking-[0.06em] text-white">
                    {registration.userId}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-white">
                  <Clock className="h-3.5 w-3.5 text-[#E8631A]" />
                  <span className="tabular-nums">
                    {countdown.isExpired ? 'Expired' : countdown.formatted}
                  </span>
                </div>
              </div>
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/65">
                <MailCheck className="h-3.5 w-3.5 text-[#E8631A]" />
                Sent to <strong className="text-white">{registration.email}</strong>
              </p>
            </div>
          )}

          <div>
            <label
              htmlFor="verify-email-otp"
              className="mb-2.5 block text-[11px] font-bold tracking-[0.08em] text-white/80 uppercase"
            >
              6-Digit Email OTP
            </label>
            <div className="flex justify-center sm:justify-start">
              <PinInput
                id="verify-email-otp"
                value={emailOtp}
                onChange={(val) => {
                  setEmailOtp(val)
                  if (errors.emailOtp) setErrors({})
                }}
                length={6}
                masked={false}
                hasError={Boolean(errors.emailOtp)}
              />
            </div>
            {errors.emailOtp && (
              <p className="mt-2 text-xs text-[#FF9B5C]">{errors.emailOtp}</p>
            )}
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-white/12 bg-white/5 px-3.5 py-2.5 text-xs text-white/70">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#E8631A]" />
            <span>
              In dev without SMTP, check backend logs for{' '}
              <code className="font-mono text-white">[DEV EMAIL]</code>.
            </span>
          </div>

          <button
            type="submit"
            disabled={submitting || countdown.isExpired}
            className="bz-btn-material inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm text-white disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            {submitting ? 'Verifying…' : 'Verify & Activate Account'}
          </button>
        </form>
      )}
    </AuthLayout>
  )
}
