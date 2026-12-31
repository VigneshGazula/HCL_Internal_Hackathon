import { useMemo, useState } from 'react'
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  CreditCard,
  FileBadge2,
  FileWarning,
  Gauge,
  History,
  IdCard,
  KeyRound,
  Lock,
  UserRound,
  XCircle,
} from 'lucide-react'
import {
  APPLICATION_STATUSES,
  APPLY_FIELDS,
  SCORE_RULES,
  SECURITY_CONTROLS,
  WORKFLOW_STEPS,
  type WorkflowStep,
} from '../data/landingData.ts'
import { useScrollReveal } from '../hooks/useScrollReveal.ts'
import { AnimatedNumber } from './AnimatedNumber.tsx'

type SalaryBand = 'low' | 'mid' | 'high'

function renderStepIcon(icon: WorkflowStep['icon']) {
  switch (icon) {
    case 'clipboard-list':
      return <ClipboardList className="h-4 w-4" aria-hidden="true" />
    case 'gauge':
      return <Gauge className="h-4 w-4" aria-hidden="true" />
    case 'badge-check':
      return <BadgeCheck className="h-4 w-4" aria-hidden="true" />
    case 'key-round':
      return <KeyRound className="h-4 w-4" aria-hidden="true" />
  }
}

const APPLY_ICONS = [UserRound, Briefcase, FileBadge2, IdCard]
const PIN_ICONS = [CreditCard, KeyRound, IdCard, Lock, History]

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [hasTwoPlusCards, setHasTwoPlusCards] = useState(false)
  const [salaryBand, setSalaryBand] = useState<SalaryBand>('mid')

  const activeStep = WORKFLOW_STEPS[activeIndex]
  const progressPercent = ((activeIndex + 1) / WORKFLOW_STEPS.length) * 100
  const { ref, isVisible } = useScrollReveal<HTMLElement>()

  const simulatedResult = useMemo(() => {
    if (hasTwoPlusCards) {
      return {
        score: 300,
        decision: 'Gold card',
        limit: '20,000 USD',
        reason: 'Already holds 2 or more credit cards',
        swatch: 'from-[#FCE8AC] via-[#D8A540] to-[#8C6115] text-[#1E1404]',
        tag: 'GOLD',
      }
    }
    if (salaryBand === 'high') {
      return {
        score: 500,
        decision: 'Platinum card',
        limit: '40,000 USD',
        reason: 'Annual salary greater than 200,000 USD',
        swatch: 'from-[#F4F6F9] via-[#C6CDD8] to-[#7D899B] text-[#0F1B2D]',
        tag: 'PLATINUM',
      }
    }
    if (salaryBand === 'mid') {
      return {
        score: 150,
        decision: 'Visa card',
        limit: '10,000 USD',
        reason: 'Annual salary between 50,000 and 200,000 USD',
        swatch: 'from-[#2B4263] via-[#172842] to-[#0B1422] text-white border border-white/40',
        tag: 'VISA',
      }
    }
    return {
      score: 50,
      decision: 'Request additional documents',
      limit: 'N/A',
      reason: 'Annual salary below 50,000 USD',
      swatch: 'from-[#261912] to-[#0F1B2D] text-[#E8631A] border border-[#E8631A]/45',
      tag: 'DOCS REQ.',
    }
  }, [hasTwoPlusCards, salaryBand])

  const meterPercent = (simulatedResult.score / 500) * 100

  return (
    <section
      id="how-it-works"
      ref={ref}
      className="relative overflow-hidden border-b border-white/10 bg-[#0B1422] py-20 text-white sm:py-24"
    >
      <div
        className="animate-glow-roam pointer-events-none absolute bottom-[8%] left-[-8%] h-[460px] w-[560px] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(232,99,26,0.28) 0%, rgba(11,20,34,0) 70%)',
        }}
        aria-hidden="true"
      />

      <div
        className="scroll-reveal relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        data-visible={isVisible}
      >
        <div className="flex items-center justify-between border-b border-white/15 pb-3 text-[11px] font-semibold tracking-[0.2em] text-white/55 uppercase">
          <span>02 — Four Core Flows</span>
          <span className="font-light text-white/40" aria-hidden="true">
            +
          </span>
        </div>

        <div className="mt-8 grid items-end gap-6 lg:grid-cols-12">
          <p className="max-w-sm text-xs leading-relaxed tracking-[0.04em] text-white/60 uppercase lg:col-span-4">
            Step through all four hackathon workflows and test the Flow 2 rating
            rules interactively.
          </p>
          <div className="lg:col-span-8 lg:text-right">
            <h2 className="text-[clamp(2.4rem,6vw,4.8rem)] leading-[0.88] font-extrabold tracking-[-0.045em] text-white uppercase">
              <span className="converge-right block">Apply. Rate.</span>
              <span className="converge-left block text-white/90">
                Issue. <span className="text-[#E8631A]">Activate.</span>
              </span>
            </h2>
          </div>
        </div>

        {/* Upgraded tactile frosted-glass stepper with live orange progress rail */}
        <div className="mt-11">
          <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#E8631A] via-[#FF7D2E] to-[#FF9B5C] shadow-[0_0_16px_rgba(232,99,26,0.75)] transition-all duration-400"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div
            className="grid grid-cols-2 gap-3 md:grid-cols-4"
            role="tablist"
            aria-label="Application flows"
          >
            {WORKFLOW_STEPS.map((step, index) => {
              const isActive = index === activeIndex
              const isPast = index < activeIndex
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveIndex(index)}
                  className={`group relative flex items-center gap-3 overflow-hidden rounded-xl border p-3.5 text-left transition-all duration-200 sm:p-4 ${
                    isActive
                      ? 'bz-glass border-[#E8631A]/70 text-white shadow-[0_14px_30px_-14px_rgba(232,99,26,0.5)]'
                      : isPast
                        ? 'border-white/20 bg-white/[0.06] text-white/90 hover:border-[#E8631A]/50'
                        : 'border-white/10 bg-white/[0.025] text-white/60 hover:border-white/25 hover:bg-white/[0.05] hover:text-white'
                  }`}
                >
                  {isActive && (
                    <span
                      className="absolute top-0 right-0 left-0 h-[2.5px] bg-gradient-to-r from-[#FF7D2E] via-[#E8631A] to-[#FF9B5C]"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-all ${
                      isActive
                        ? 'bg-[#E8631A] text-white shadow-[0_6px_16px_-4px_rgba(232,99,26,0.8)]'
                        : isPast
                          ? 'bg-white/15 text-[#E8631A]'
                          : 'bg-white/8 text-white/55 group-hover:text-white'
                    }`}
                  >
                    {renderStepIcon(step.icon)}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`tabular-nums text-[10px] font-bold tracking-[0.12em] uppercase ${
                        isActive ? 'text-[#FF9B5C]' : 'text-white/45'
                      }`}
                    >
                      Flow 0{index + 1}
                    </p>
                    <p className="truncate text-sm font-bold">
                      {step.shortTitle}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Rich frosted-glass flow panel */}
        <div
          key={activeStep.id}
          role="tabpanel"
          className="bz-glass animate-panel-in mt-6 rounded-2xl p-6 sm:p-8 lg:p-9"
        >
          <div className="grid items-start gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left stage summary */}
            <div className="lg:col-span-5">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E8631A]/40 bg-[#E8631A]/15 px-3 py-1 text-[10.5px] font-bold tracking-[0.12em] text-[#FF9B5C] uppercase">
                <span className="h-1.5 w-1.5 rounded-full bg-[#E8631A]" />
                Stage {activeStep.number} of 04
              </div>

              <h3 className="font-wordmark mt-4 text-2xl leading-tight font-bold text-white sm:text-[28px]">
                {activeStep.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-white/70">
                {activeStep.summary}
              </p>

              <div className="mt-5 rounded-xl border border-white/12 border-l-2 border-l-[#E8631A] bg-[#0B1422]/80 px-4 py-3 text-xs leading-relaxed text-white/85">
                {activeStep.acceptance}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                  className="bz-btn-secondary inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs disabled:opacity-35 disabled:hover:bg-white/8 disabled:hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={activeIndex === WORKFLOW_STEPS.length - 1}
                  onClick={() =>
                    setActiveIndex((prev) =>
                      Math.min(WORKFLOW_STEPS.length - 1, prev + 1),
                    )
                  }
                  className="bz-btn-material inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-xs text-white disabled:opacity-35"
                >
                  Next flow
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Right rich interactive visual area */}
            <div className="lg:col-span-7">
              {activeStep.id === 'apply' && (
                <div className="space-y-4">
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    {APPLY_FIELDS.map((field, idx) => {
                      const Icon = APPLY_ICONS[idx]
                      return (
                        <div
                          key={field.label}
                          className="group rounded-xl border border-white/12 bg-[#0B1422]/85 p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E8631A]/50"
                        >
                          <div className="flex items-center justify-between">
                            <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#E8631A] transition-colors group-hover:bg-[#E8631A] group-hover:text-white">
                              <Icon className="h-4 w-4" aria-hidden="true" />
                            </span>
                            <span className="tabular-nums text-[11px] font-bold text-white/35">
                              0{idx + 1}
                            </span>
                          </div>
                          <p className="mt-3.5 text-sm font-bold text-white">
                            {field.label}
                          </p>
                          <p className="mt-1 text-xs text-white/55">
                            {field.detail}
                          </p>
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-3 rounded-xl border border-[#E8631A]/30 bg-[#E8631A]/10 px-4 py-3 text-xs">
                    <span className="font-semibold text-white">
                      Valid submission automatically triggers credit rating
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(1)}
                      className="inline-flex shrink-0 items-center gap-1 font-bold text-[#FF9B5C] hover:text-white"
                    >
                      Flow 2
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {activeStep.id === 'evaluate' && (
                <div className="space-y-4">
                  <div className="rounded-xl border border-white/15 bg-[#0B1422]/90 p-5 shadow-inner">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold tracking-[0.12em] text-white/80 uppercase">
                        Interactive Score Estimator
                      </p>
                      <span
                        className={`rounded-md bg-gradient-to-br px-2.5 py-1 text-[10px] font-extrabold tracking-[0.12em] uppercase shadow-md ${simulatedResult.swatch}`}
                      >
                        {simulatedResult.tag}
                      </span>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <p className="mb-2 text-[11px] font-semibold text-white/55">
                          Existing credit cards held
                        </p>
                        <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-white/12 bg-[#0F1B2D] p-1">
                          <button
                            type="button"
                            onClick={() => setHasTwoPlusCards(false)}
                            className={`rounded-md py-2 text-xs font-bold transition-all ${
                              !hasTwoPlusCards
                                ? 'bg-[#E8631A] text-white shadow-[0_4px_12px_rgba(232,99,26,0.5)]'
                                : 'text-white/60 hover:text-white'
                            }`}
                          >
                            0–1 cards
                          </button>
                          <button
                            type="button"
                            onClick={() => setHasTwoPlusCards(true)}
                            className={`rounded-md py-2 text-xs font-bold transition-all ${
                              hasTwoPlusCards
                                ? 'bg-[#E8631A] text-white shadow-[0_4px_12px_rgba(232,99,26,0.5)]'
                                : 'text-white/60 hover:text-white'
                            }`}
                          >
                            2+ cards
                          </button>
                        </div>
                      </div>

                      <div>
                        <p className="mb-2 text-[11px] font-semibold text-white/55">
                          Annual salary (USD)
                        </p>
                        <div className="grid grid-cols-3 gap-1 rounded-lg border border-white/12 bg-[#0F1B2D] p-1">
                          {[
                            { id: 'low' as const, label: '< 50k' },
                            { id: 'mid' as const, label: '50–200k' },
                            { id: 'high' as const, label: '> 200k' },
                          ].map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={hasTwoPlusCards}
                              onClick={() => setSalaryBand(opt.id)}
                              className={`rounded-md py-2 text-[11px] font-bold transition-all disabled:opacity-35 ${
                                salaryBand === opt.id && !hasTwoPlusCards
                                  ? 'bg-[#E8631A] text-white shadow-[0_4px_12px_rgba(232,99,26,0.5)]'
                                  : 'text-white/60 hover:text-white'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Live meter readout */}
                    <div className="mt-5 border-t border-white/12 pt-4">
                      <div className="flex items-end justify-between gap-4">
                        <div key={simulatedResult.decision} className="animate-pop">
                          <p className="text-base font-bold text-white">
                            {simulatedResult.decision}
                            {simulatedResult.limit !== 'N/A' && (
                              <span className="tabular-nums ml-2 text-sm font-semibold text-white/65">
                                {simulatedResult.limit}
                              </span>
                            )}
                          </p>
                          <p className="mt-0.5 text-xs text-white/55">
                            {simulatedResult.reason}
                          </p>
                        </div>
                        <p className="font-wordmark tabular-nums text-4xl leading-none font-extrabold text-[#E8631A]">
                          <AnimatedNumber value={simulatedResult.score} durationMs={450} />
                        </p>
                      </div>

                      <div className="mt-3.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#E8631A] to-[#FF9B5C] shadow-[0_0_12px_rgba(232,99,26,0.75)] transition-all duration-500"
                          style={{ width: `${meterPercent}%` }}
                        />
                      </div>
                      <div className="tabular-nums mt-1.5 flex justify-between text-[10px] font-semibold text-white/40">
                        <span>50</span>
                        <span>150</span>
                        <span>300</span>
                        <span>500</span>
                      </div>
                    </div>
                  </div>

                  {/* Rule rows highlighting active match */}
                  <div className="grid gap-2 sm:grid-cols-2">
                    {SCORE_RULES.map((rule) => {
                      const active = rule.score === simulatedResult.score
                      return (
                        <div
                          key={rule.score}
                          className={`flex items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs transition-all ${
                            active
                              ? 'border-[#E8631A]/70 bg-[#E8631A]/15 text-white'
                              : 'border-white/10 bg-white/[0.03] text-white/65'
                          }`}
                        >
                          <span className="font-medium">{rule.condition}</span>
                          <span
                            className={`tabular-nums shrink-0 rounded px-2 py-0.5 font-extrabold ${
                              active
                                ? 'bg-[#E8631A] text-white'
                                : 'bg-white/10 text-white/85'
                            }`}
                          >
                            {rule.score}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {activeStep.id === 'decide' && (
                <div className="grid gap-3.5 sm:grid-cols-3">
                  {APPLICATION_STATUSES.map((status) => (
                    <div
                      key={status.id}
                      className={`flex flex-col rounded-xl border bg-[#0B1422]/85 p-5 transition-all hover:-translate-y-0.5 ${
                        status.tone === 'success'
                          ? 'border-white/25 hover:border-white/45'
                          : status.tone === 'danger'
                            ? 'border-[#E8631A]/35 hover:border-[#E8631A]/65'
                            : 'border-white/15 hover:border-white/35'
                      }`}
                    >
                      <span
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg ${
                          status.tone === 'success'
                            ? 'bg-white text-[#0F1B2D]'
                            : status.tone === 'danger'
                              ? 'bg-[#E8631A] text-white'
                              : 'border border-white/20 bg-white/10 text-white'
                        }`}
                      >
                        {status.tone === 'success' ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : status.tone === 'danger' ? (
                          <XCircle className="h-5 w-5" />
                        ) : (
                          <FileWarning className="h-5 w-5" />
                        )}
                      </span>
                      <p className="mt-4 text-sm font-bold text-white">
                        {status.title}
                      </p>
                      <p className="mt-1.5 flex-1 text-xs leading-relaxed text-white/60">
                        {status.description}
                      </p>
                      {status.id === 'approved' && (
                        <div className="mt-4 flex gap-1.5 pt-3 border-t border-white/10">
                          <span className="h-2.5 flex-1 rounded-sm bg-gradient-to-r from-[#F4F6F9] to-[#7D899B]" title="Platinum" />
                          <span className="h-2.5 flex-1 rounded-sm bg-gradient-to-r from-[#FCE8AC] to-[#8C6115]" title="Gold" />
                          <span className="h-2.5 flex-1 rounded-sm bg-gradient-to-r from-[#2B4263] to-[#E8631A]" title="Visa" />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {activeStep.id === 'activate' && (
                <ol className="space-y-2.5">
                  {SECURITY_CONTROLS.map((ctrl, idx) => {
                    const Icon = PIN_ICONS[idx]
                    return (
                      <li
                        key={ctrl.id}
                        className="group flex items-center gap-4 rounded-xl border border-white/12 bg-[#0B1422]/85 px-4 py-3.5 transition-all hover:border-[#E8631A]/50"
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/5 text-[#E8631A] transition-colors group-hover:bg-[#E8631A] group-hover:text-white">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-white">
                            {ctrl.label}
                          </p>
                          <p className="text-xs text-white/55">{ctrl.detail}</p>
                        </div>
                        {ctrl.id === 'new-pin' ? (
                          <div className="hidden gap-1 sm:flex" aria-hidden="true">
                            {[0, 1, 2, 3].map((d) => (
                              <span
                                key={d}
                                className="flex h-6 w-6 items-center justify-center rounded border border-[#E8631A]/40 bg-[#E8631A]/15 text-[10px] font-bold text-[#FF9B5C]"
                              >
                                •
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="tabular-nums hidden text-xs font-bold text-white/30 sm:block">
                            {ctrl.step}
                          </span>
                        )}
                      </li>
                    )
                  })}
                </ol>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
