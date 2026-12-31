import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Sparkles } from 'lucide-react'
import { ApiError, authApi } from '../api/auth.ts'
import { AuthLayout } from '../components/AuthLayout.tsx'
import { useToast } from '../components/ToastContext.tsx'
import { useAuth } from '../context/AuthContext.tsx'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { setSession, enterDemoMode } = useAuth()
  const { showToast } = useToast()

  const redirectTo =
    (location.state as { from?: string } | null)?.from ?? '/dashboard'

  const [userId, setUserId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setFormError(null)

    const next: Record<string, string> = {}
    const cleanedId = userId.trim().toUpperCase()
    if (!cleanedId) {
      next.userId = 'Enter your Bank Zenith User ID.'
    } else if (!/^BZ\d{6}$/.test(cleanedId)) {
      next.userId = 'User ID must match BZ followed by 6 digits (e.g. BZ482910).'
    }
    if (!password) {
      next.password = 'Enter your password.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const session = await authApi.login({ userId: cleanedId, password })
      setSession(session)
      showToast(`Welcome back, ${session.user.firstName}!`, 'success')
      navigate(redirectTo, { replace: true })
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.body.validationErrors) setErrors(err.body.validationErrors)
        setFormError(
          err.status === 401
            ? 'Invalid user ID or password'
            : err.body.message,
        )
      } else {
        setFormError('Unable to sign in. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Customer Login"
      subtitle="Sign in with your Bank Zenith User ID (BZXXXXXX) and password."
      panelHeading="Welcome back."
      panelDescription="Track your credit rating, inspect your issued virtual card, activate your PIN, and review the full audit trail."
    >
      {formError && (
        <div
          className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#E8631A]/45 bg-[#E8631A]/12 px-3.5 py-3 text-xs font-medium text-white"
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#E8631A]" />
          <span>{formError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-user-id"
            className="mb-1.5 block text-[11px] font-bold tracking-[0.08em] text-white/75 uppercase"
          >
            User ID
          </label>
          <input
            id="login-user-id"
            type="text"
            autoComplete="username"
            placeholder="BZ482910"
            value={userId}
            onChange={(e) => {
              setUserId(e.target.value.toUpperCase())
              if (errors.userId) setErrors((prev) => ({ ...prev, userId: '' }))
            }}
            className={`bz-input ${errors.userId ? 'bz-input-error' : ''}`}
          />
          {errors.userId && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#E8631A]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {errors.userId}
            </p>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="login-password"
              className="text-[11px] font-bold tracking-[0.08em] text-white/75 uppercase"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-[#E8631A] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errors.password) setErrors((prev) => ({ ...prev, password: '' }))
              }}
              className={`bz-input pr-11 ${errors.password ? 'bz-input-error' : ''}`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-white/55 hover:text-white"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#E8631A]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {errors.password}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bz-btn-material inline-flex w-full items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold text-white disabled:opacity-65"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Signing in…' : 'Log in'}
        </button>

        <div className="relative flex items-center py-1">
          <div className="flex-1 border-t border-white/15" />
          <span className="mx-3 text-[10.5px] font-semibold tracking-[0.12em] text-white/45 uppercase">
            or preview without backend
          </span>
          <div className="flex-1 border-t border-white/15" />
        </div>

        <button
          type="button"
          onClick={() => {
            enterDemoMode()
            showToast('Entered UI Demo Mode.', 'info')
            navigate(redirectTo, { replace: true })
          }}
          className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-white/25 bg-white/5 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-[#E8631A] hover:bg-white/10"
        >
          <Sparkles className="h-4 w-4 text-[#E8631A]" />
          Explore UI Demo Mode
          <ArrowRight className="h-4 w-4" />
        </button>

        <p className="pt-2 text-center text-sm text-white/60">
          New to Bank Zenith?{' '}
          <Link
            to="/signup"
            className="font-bold text-white underline decoration-[#E8631A] decoration-2 underline-offset-4 hover:text-[#E8631A]"
          >
            Open an account
          </Link>
        </p>
      </form>
    </AuthLayout>
  )
}
