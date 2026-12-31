import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import {
  APPLICATION_STATUSES,
  APPLY_FIELDS,
  SCORE_RULES,
  SECURITY_CONTROLS,
  WORKFLOW_STEPS,
} from '../data/landingData.ts'
import { useScrollReveal } from '../hooks/useScrollReveal.ts'
import { AnimatedNumber } from './AnimatedNumber.tsx'

type SalaryBand = 'low' | 'mid' | 'high'

export function HowItWorksSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const [hasTwoPlusCards, setHasTwoPlusCards] = useState(false)
  const [salaryBand, setSalaryBand] = useState<SalaryBand>('mid')

  const activeStep = WORKFLOW_STEPS[activeIndex]
  const { ref, isVisible } = useScrollReveal<HTMLElement>()

  const simulatedResult = useMemo(() => {
    if (hasTwoPlusCards) {
      return {
        score: 300,
        decision: 'Gold card',
        limit: '20,000 USD',
        reason: 'Already holds 2 or more credit cards',
      }
    }
    if (salaryBand === 'high') {
      return {
        score: 500,
        decision: 'Platinum card',
        limit: '40,000 USD',
        reason: 'Annual salary greater than 200,000 USD',
      }
    }
    if (salaryBand === 'mid') {
      return {
        score: 150,
        decision: 'Visa card',
        limit: '10,000 USD',
        reason: 'Annual salary between 50,000 and 200,000 USD',
      }
    }
    return {
      score: 50,
      decision: 'Request additional documents',
      limit: 'N/A',
      reason: 'Annual salary below 50,000 USD',
    }
  }, [hasTwoPlusCards, salaryBand])

  return (
    <section
      id="how-it-works"
      ref={ref}
      className="relative overflow-hidden border-b border-white/10 bg-[#0B1422] py-20 text-white sm:py-24"
    >
      <div
        className="animate-glow-roam pointer-events-none absolute bottom-[10%] left-[-8%] h-[420px] w-[520px] rounded-full blur-[130px]"
        style={{
          background:
            'radial-gradient(circle, rgba(232,99,26,0.2) 0%, rgba(11,20,34,0) 70%)',
        }}
        aria-hidden="true"
      />

      <div
        className="scroll-reveal relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        data-visible={isVisible}
      >
        {/* Chapter header */}
        <div className="flex items-center justify-between border-b border-white/15 pb-3 text-[11px] font-semibold tracking-[0.2em] text-white/55 uppercase">
          <span>02 — Four Core Flows</span>
          <span className="font-light text-white/40" aria-hidden="true">
            +
          </span>
        </div>

        {/* Opposing-convergence display headline (right aligned like reference Ch 02) */}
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

        {/* Underline flow selector */}
        <div
          className="mt-12 flex gap-7 overflow-x-auto border-b border-white/15 sm:gap-12"
          role="tablist"
          aria-label="Application flows"
        >
          {WORKFLOW_STEPS.map((step, index) => {
            const isActive = index === activeIndex
            return (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveIndex(index)}
                className={`relative shrink-0 pb-4 text-left text-xs tracking-[0.12em] uppercase transition-colors ${
                  isActive
                    ? 'font-bold text-white'
                    : 'font-medium text-white/45 hover:text-white/80'
                }`}
              >
                <span className="tabular-nums mr-2 text-[#E8631A]">
                  0{index + 1}
                </span>
                {step.shortTitle}
                <span
                  className={`absolute right-0 bottom-[-1px] left-0 h-[2px] transition-colors ${
                    isActive ? 'bg-[#E8631A]' : 'bg-transparent'
                  }`}
                  aria-hidden="true"
                />
              </button>
            )
          })}
        </div>

        {/* Active flow panel */}
        <div
          key={activeStep.id}
          role="tabpanel"
          className="animate-panel-in mt-10 grid items-start gap-10 lg:grid-cols-12"
        >
          <div className="lg:col-span-5">
            <h3 className="text-2xl font-bold text-white">
              {activeStep.title}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-white/65">
              {activeStep.summary}
            </p>
            <p className="mt-5 border-l-2 border-[#E8631A] pl-4 text-xs leading-relaxed text-white/80">
              {activeStep.acceptance}
            </p>

            <div className="mt-8 flex items-center gap-3">
              <button
                type="button"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1 rounded-md border border-white/20 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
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
                className="inline-flex items-center gap-1 rounded-md bg-[#E8631A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#C95212] disabled:opacity-30"
              >
                Next flow
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            {activeStep.id === 'apply' && (
              <dl className="divide-y divide-white/12 border-t border-b border-white/12">
                {APPLY_FIELDS.map((field, idx) => (
                  <div
                    key={field.label}
                    className="grid gap-1 py-4 sm:grid-cols-12 sm:items-baseline"
                  >
                    <dt className="flex items-baseline gap-3 text-sm font-semibold text-white sm:col-span-6">
                      <span className="tabular-nums text-xs text-[#E8631A]">
                        0{idx + 1}
                      </span>
                      {field.label}
                    </dt>
                    <dd className="text-sm text-white/60 sm:col-span-6 sm:text-right">
                      {field.detail}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {activeStep.id === 'evaluate' && (
              <div className="space-y-6">
                <div className="bz-glass rounded-2xl p-5 sm:p-6">
                  <p className="text-xs font-bold tracking-[0.12em] text-white/75 uppercase">
                    Interactive Score Estimator
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="mb-2 text-xs text-white/55">
                        Existing credit cards held
                      </p>
                      <div className="inline-flex rounded-md border border-white/15 bg-[#0F1B2D] p-0.5">
                        <button
                          type="button"
                          onClick={() => setHasTwoPlusCards(false)}
                          className={`rounded px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            !hasTwoPlusCards
                              ? 'bg-[#E8631A] text-white'
                              : 'text-white/65 hover:text-white'
                          }`}
                        >
                          0–1 cards
                        </button>
                        <button
                          type="button"
                          onClick={() => setHasTwoPlusCards(true)}
                          className={`rounded px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                            hasTwoPlusCards
                              ? 'bg-[#E8631A] text-white'
                              : 'text-white/65 hover:text-white'
                          }`}
                        >
                          2+ cards
                        </button>
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-xs text-white/55">
                        Annual salary (USD)
                      </p>
                      <div className="inline-flex rounded-md border border-white/15 bg-[#0F1B2D] p-0.5">
                        {[
                          { id: 'low' as const, label: '< 50k' },
                          { id: 'mid' as const, label: '50k–200k' },
                          { id: 'high' as const, label: '> 200k' },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={hasTwoPlusCards}
                            onClick={() => setSalaryBand(opt.id)}
                            className={`rounded px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-35 ${
                              salaryBand === opt.id && !hasTwoPlusCards
                                ? 'bg-[#E8631A] text-white'
                                : 'text-white/65 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div
                    key={simulatedResult.score}
                    className="animate-pop mt-5 flex items-baseline justify-between border-t border-white/15 pt-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">
                        {simulatedResult.decision}
                        {simulatedResult.limit !== 'N/A' && (
                          <span className="tabular-nums ml-2 font-medium text-white/60">
                            {simulatedResult.limit}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-xs text-white/55">
                        {simulatedResult.reason}
                      </p>
                    </div>
                    <p className="tabular-nums text-4xl font-extrabold text-[#E8631A]">
                      <AnimatedNumber value={simulatedResult.score} durationMs={480} />
                    </p>
                  </div>
                </div>

                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/20 text-white/55">
                    <tr>
                      <th className="py-2 font-semibold">Condition</th>
                      <th className="py-2 text-right font-semibold">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {SCORE_RULES.map((rule) => (
                      <tr key={rule.score}>
                        <td className="py-2.5 text-white/80">
                          {rule.condition}
                        </td>
                        <td className="tabular-nums py-2.5 text-right font-bold text-white">
                          {rule.score}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {activeStep.id === 'decide' && (
              <dl className="divide-y divide-white/12 border-t border-b border-white/12">
                {APPLICATION_STATUSES.map((status) => (
                  <div key={status.id} className="flex items-start gap-3 py-4">
                    <span
                      className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${
                        status.tone === 'success'
                          ? 'bg-[#FFFFFF]'
                          : status.tone === 'danger'
                            ? 'bg-[#E8631A]'
                            : 'bg-[#F7F7F5]/50'
                      }`}
                      aria-hidden="true"
                    />
                    <div>
                      <dt className="text-sm font-bold text-white">
                        {status.title}
                      </dt>
                      <dd className="mt-1 text-sm leading-relaxed text-white/60">
                        {status.description}
                      </dd>
                    </div>
                  </div>
                ))}
              </dl>
            )}

            {activeStep.id === 'activate' && (
              <ol className="divide-y divide-white/12 border-t border-b border-white/12">
                {SECURITY_CONTROLS.map((ctrl) => (
                  <li
                    key={ctrl.id}
                    className="grid gap-1 py-3.5 sm:grid-cols-12 sm:items-baseline"
                  >
                    <span className="flex items-baseline gap-3 text-sm font-semibold text-white sm:col-span-5">
                      <span className="tabular-nums text-xs text-[#E8631A]">
                        {ctrl.step}
                      </span>
                      {ctrl.label}
                    </span>
                    <span className="text-sm text-white/60 sm:col-span-7 sm:text-right">
                      {ctrl.detail}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
