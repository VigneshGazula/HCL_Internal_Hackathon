import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  Bell,
  Check,
  ChevronDown,
  CreditCard,
  Gift,
  Lock,
  Mail,
  RotateCw,
  ShieldCheck,
  Snowflake,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Card3DWrapper } from '../components/Card3DWrapper';
import type { CardTier } from '../types/api';

interface CardTierSpec {
  tier: CardTier;
  title: string;
  tagline: string;
  score: string;
  limit: string;
  limitNum: number;
  fee: string;
  rewards: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  benefits: string[];
}

const CARD_TIERS: CardTierSpec[] = [
  {
    tier: 'VISA',
    title: 'NovaBank VISA',
    tagline: 'Everyday spending made effortless.',
    score: 'Score 150+',
    limit: '$10,000',
    limitNum: 10000,
    fee: '$0 / yr',
    rewards: '1.5x points',
    accentBg: 'from-indigo-600/15 via-blue-500/10 to-transparent',
    accentText: 'text-indigo-600 dark:text-indigo-300',
    accentBorder: 'border-indigo-500/40',
    benefits: [
      '1.5x points on groceries, transit & daily coffee',
      'Zero foreign transaction fees anywhere',
      'Instant card freeze & online spend controls',
    ],
  },
  {
    tier: 'GOLD',
    title: 'NovaBank GOLD',
    tagline: 'Brushed metal built for dining & travel.',
    score: 'Score 300+',
    limit: '$20,000',
    limitNum: 20000,
    fee: '$95 / yr',
    rewards: '3x points',
    accentBg: 'from-gold-500/20 via-amber-400/10 to-transparent',
    accentText: 'text-gold-600 dark:text-gold-300',
    accentBorder: 'border-gold-500/50',
    benefits: [
      '3x points on restaurants, flights & hotels',
      'Complimentary purchase & travel protection',
      'Priority credit limit increase reviews',
    ],
  },
  {
    tier: 'PLATINUM',
    title: 'NovaBank PLATINUM',
    tagline: 'Maximum limit, lounge access & 5x rewards.',
    score: 'Score 500',
    limit: '$40,000',
    limitNum: 40000,
    fee: '$250 / yr',
    rewards: '5x points',
    accentBg: 'from-slate-500/20 via-navy-800/15 to-transparent',
    accentText: 'text-navy-900 dark:text-slate-200',
    accentBorder: 'border-slate-400/50',
    benefits: [
      '5x points on airlines, hotels & fine dining',
      'Dedicated concierge & global lounge entry',
      'Highest $40,000 limit & statement credit boosts',
    ],
  },
];

const FAQS = [
  {
    q: 'How does NovaBank decide which card I qualify for?',
    a: 'Our credit-rating service scores your salary, declared cards, and any active NovaBank cards you already hold. If your preferred card exceeds your score, we automatically present a counter-offer for your highest eligible tier so you stay in control.',
  },
  {
    q: 'How are my card number and first-time PIN kept safe?',
    a: 'Every card number and temporary PIN is encrypted with AES-256-GCM. After login and password confirmation, you can reveal your credentials once—and the temporary PIN is erased immediately afterward.',
  },
  {
    q: 'Can I hold more than one NovaBank card?',
    a: 'Yes! You can hold one active card of each tier (Visa, Gold, and Platinum). Our scoring engine counts your existing NovaBank cards automatically.',
  },
  {
    q: 'Are payments and card numbers real?',
    a: 'No. NovaBank is a simulated banking platform for demonstration and testing. Do not enter real SSNs or personal financial data.',
  },
];

const revealProps = {
  initial: { opacity: 0, y: 28 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.18 },
  transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const },
};

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [selectedTier, setSelectedTier] = useState<CardTier>('PLATINUM');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mockFrozen, setMockFrozen] = useState(false);
  const [contactSent, setContactSent] = useState(false);

  const activeSpec = CARD_TIERS.find((c) => c.tier === selectedTier) ?? CARD_TIERS[2];

  const handleApplyCard = (tier: CardTier) => {
    const target = `/apply?card=${tier}`;
    if (isAuthenticated) {
      navigate(target);
    } else {
      navigate(`/signup?redirect=${encodeURIComponent(target)}`);
    }
  };

  return (
    <div className="space-y-10 pb-12 sm:space-y-16">
      {/* 2. HERO SECTION (Dark Navy Block) */}
      <section className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-8">
        <div className="relative overflow-hidden rounded-[2.25rem] bg-[#0B1230] px-6 py-12 text-white shadow-2xl sm:px-12 sm:py-16 lg:px-16">
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#4F46E5]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-[#D4AF37]/20 blur-3xl" />

          <div className="relative z-10 grid items-center gap-12 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="lg:col-span-6"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-[#D4AF37]/10 px-3.5 py-1.5 text-xs font-semibold text-[#F5E096]">
                <Sparkles className="h-3.5 w-3.5" />
                Smart Credit, Built for Speed
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                A smarter card that{' '}
                <span className="bg-gradient-to-r from-indigo-300 via-white to-[#D4AF37] bg-clip-text text-transparent">
                  moves with you.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
                Pick Visa, Gold, or Platinum. Get scored in seconds, reveal your card safely once, and control every dollar from one clean app.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to={isAuthenticated ? '/apply' : '/signup?redirect=%2Fapply'}
                  className="inline-flex items-center gap-2 rounded-2xl bg-[#D4AF37] px-6 py-3.5 text-sm font-bold text-[#0B1230] shadow-gold transition hover:bg-[#E5C65C]"
                >
                  Apply Now
                  <ArrowRight className="h-4 w-4" />
                </Link>
                {!isAuthenticated && (
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-5 py-3.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Sign In
                  </Link>
                )}
              </div>

              <p className="mt-6 flex items-center gap-2 text-xs text-slate-400">
                <RotateCw className="h-3.5 w-3.5 text-[#D4AF37]" />
                Drag or use arrow keys on the 3D card to inspect front &amp; back. Double-click to reset.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.1 }}
              className="lg:col-span-6"
            >
              <Card3DWrapper
                tier={selectedTier}
                holderName="ALEXANDER MORGAN"
                limitUsd={activeSpec.limitNum}
              />
            </motion.div>
          </div>
        </div>
      </section>

      {/* 3. CARD PICKER (Light Off-White Rounded Section with Dynamic Accent) */}
      <section id="cards" className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          {...revealProps}
          className={`rounded-[2.25rem] border bg-gradient-to-br ${activeSpec.accentBg} bg-white p-6 shadow-soft dark:bg-navy-900 sm:p-12 ${activeSpec.accentBorder}`}
        >
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <div>
              <span className={`text-xs font-bold uppercase tracking-widest ${activeSpec.accentText}`}>
                Choose Your Tier
              </span>
              <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-4xl">
                Three cards. Zero guesswork.
              </h2>
            </div>

            {/* Interactive Tabs */}
            <div
              role="tablist"
              aria-label="NovaBank card tiers"
              className="inline-flex rounded-2xl border border-slate-200 bg-offwhite p-1.5 dark:border-slate-700 dark:bg-navy-950"
            >
              {CARD_TIERS.map((c) => {
                const active = c.tier === selectedTier;
                return (
                  <button
                    key={c.tier}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => setSelectedTier(c.tier)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition sm:px-5 sm:text-sm ${
                      active
                        ? 'bg-[#0B1230] text-white shadow-sm dark:bg-[#D4AF37] dark:text-[#0B1230]'
                        : 'text-slate-600 hover:text-navy-900 dark:text-slate-300 dark:hover:text-white'
                    }`}
                  >
                    {c.tier}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-10 grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <Card3DWrapper
                tier={activeSpec.tier}
                holderName="NOVABANK MEMBER"
                limitUsd={activeSpec.limitNum}
              />
            </div>

            <div className="space-y-6 lg:col-span-6">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h3 className="text-2xl font-extrabold text-navy-900 dark:text-white">{activeSpec.title}</h3>
                  <span className="rounded-full bg-[#0B1230]/10 px-3 py-1 text-xs font-bold text-[#0B1230] dark:bg-white/10 dark:text-[#F5E096]">
                    {activeSpec.score}
                  </span>
                </div>
                <p className="mt-1.5 text-base text-slate-600 dark:text-slate-300">{activeSpec.tagline}</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-2xl bg-offwhite p-4 dark:bg-navy-950">
                  <span className="text-[11px] font-semibold uppercase text-slate-500">Credit Limit</span>
                  <p className="mt-1 text-lg font-extrabold text-navy-900 dark:text-white">{activeSpec.limit}</p>
                </div>
                <div className="rounded-2xl bg-offwhite p-4 dark:bg-navy-950">
                  <span className="text-[11px] font-semibold uppercase text-slate-500">Rewards</span>
                  <p className="mt-1 text-lg font-extrabold text-indigo-600 dark:text-indigo-300">{activeSpec.rewards}</p>
                </div>
                <div className="rounded-2xl bg-offwhite p-4 dark:bg-navy-950">
                  <span className="text-[11px] font-semibold uppercase text-slate-500">Annual Fee</span>
                  <p className="mt-1 text-lg font-extrabold text-navy-900 dark:text-white">{activeSpec.fee}</p>
                </div>
              </div>

              <ul className="space-y-2.5 text-sm text-slate-700 dark:text-slate-200">
                {activeSpec.benefits.map((b) => (
                  <li key={b} className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <span>{b}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => handleApplyCard(activeSpec.tier)}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#4F46E5] px-6 py-3.5 text-sm font-bold text-white shadow-soft transition hover:bg-indigo-700"
              >
                Apply for {activeSpec.tier}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      </section>

      {/* 4. ALTERNATING FEATURE BLOCKS WITH APP SCREEN MOCKUPS */}
      <section className="mx-auto max-w-6xl space-y-10 px-4 sm:px-6">
        {/* Block A: Freeze Card (Dark) */}
        <motion.div
          {...revealProps}
          className="grid items-center gap-10 rounded-[2.25rem] bg-[#0B1230] p-8 text-white sm:p-12 lg:grid-cols-2"
        >
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-300">
              <Snowflake className="h-3.5 w-3.5" />
              Instant Card Freeze
            </span>
            <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">
              Misplaced your card? Freeze it in one tap.
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Lock new purchases, online payments, or international transactions immediately—and unfreeze just as fast when it turns up.
            </p>
          </div>
          <div className="rounded-3xl border border-white/15 bg-navy-950/80 p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs text-slate-400">NovaBank PLATINUM •••• 4242</span>
                <p className="text-sm font-bold">{mockFrozen ? 'Status: FROZEN' : 'Status: ACTIVE'}</p>
              </div>
              <button
                type="button"
                onClick={() => setMockFrozen((f) => !f)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  mockFrozen ? 'bg-emerald-500 text-navy-950' : 'bg-rose-500 text-white'
                }`}
              >
                {mockFrozen ? 'Unfreeze Card' : 'Freeze Card'}
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-white/5 p-3.5">
                <span className="text-slate-400">Online Payments</span>
                <p className="mt-1 font-bold text-emerald-400">{mockFrozen ? 'Paused' : 'Enabled'}</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-3.5">
                <span className="text-slate-400">Daily Spend Cap</span>
                <p className="mt-1 font-bold text-white">$5,000 / day</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Block B: Spending Insights (Light) */}
        <motion.div
          {...revealProps}
          className="grid items-center gap-10 rounded-[2.25rem] border border-slate-200 bg-white p-8 shadow-soft dark:border-slate-800 dark:bg-navy-900 sm:p-12 lg:grid-cols-2"
        >
          <div className="order-2 rounded-3xl border border-slate-200 bg-offwhite p-6 dark:border-slate-700 dark:bg-navy-950 lg:order-1">
            <div className="flex items-center justify-between text-xs font-bold text-slate-500">
              <span>MONTHLY SPENDING</span>
              <span className="text-indigo-600 dark:text-indigo-300">$609.89 total</span>
            </div>
            <div className="mt-4 space-y-3">
              {[
                { label: 'Travel · Delta Air Lines', pct: '68%', amt: '$412.00', color: 'bg-[#4F46E5]' },
                { label: 'Groceries · Whole Foods', pct: '21%', amt: '$128.40', color: 'bg-[#D4AF37]' },
                { label: 'Transit & Dining', pct: '11%', amt: '$69.49', color: 'bg-emerald-500' },
              ].map((row) => (
                <div key={row.label} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold">
                    <span>{row.label}</span>
                    <span>{row.amt}</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-navy-800">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: row.pct }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600/10 px-3 py-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
              <TrendingUp className="h-3.5 w-3.5" />
              Spending Insights
            </span>
            <h2 className="mt-4 text-3xl font-extrabold text-navy-900 dark:text-white sm:text-4xl">
              Know where every dollar goes.
            </h2>
            <p className="mt-3 text-base text-slate-600 dark:text-slate-300">
              Search transactions by merchant or category, track available credit in real time, and download PDF monthly statements in one click.
            </p>
          </div>
        </motion.div>

        {/* Block C: Notifications & Rewards (Dark + Light Pair) */}
        <div className="grid gap-8 lg:grid-cols-2">
          <motion.div
            {...revealProps}
            className="flex flex-col justify-between rounded-[2.25rem] bg-[#0B1230] p-8 text-white sm:p-10"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#F5E096]">
                <Bell className="h-3.5 w-3.5" />
                Live Notifications
              </span>
              <h3 className="mt-4 text-2xl font-extrabold">Alerts that keep you ahead.</h3>
              <p className="mt-2 text-sm text-slate-300">
                Get instant in-app and email alerts for credit decisions, statement due dates, and security events.
              </p>
            </div>
            <div className="mt-6 space-y-2.5">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs">
                <span className="font-bold text-emerald-400">Approved</span> · NovaBank PLATINUM issued with $40,000 limit
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs">
                <span className="font-bold text-[#F5E096]">Reminder</span> · Minimum due $35.00 due in 18 days
              </div>
            </div>
          </motion.div>

          <motion.div
            {...revealProps}
            className="flex flex-col justify-between rounded-[2.25rem] border border-slate-200 bg-white p-8 shadow-soft dark:border-slate-800 dark:bg-navy-900 sm:p-10"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4AF37]/15 px-3 py-1 text-xs font-semibold text-gold-600 dark:text-[#F5E096]">
                <Gift className="h-3.5 w-3.5" />
                Rewards &amp; Points
              </span>
              <h3 className="mt-4 text-2xl font-extrabold text-navy-900 dark:text-white">
                Points that actually pay you back.
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Earn up to 5x points automatically and redeem them anytime for statement credits, travel miles, or gift vouchers.
              </p>
            </div>
            <div className="mt-6 flex items-center justify-between rounded-2xl bg-offwhite p-4 dark:bg-navy-950">
              <div>
                <span className="text-xs text-slate-500">Available Points</span>
                <p className="text-2xl font-extrabold text-navy-900 dark:text-white">1,850 pts</p>
              </div>
              <span className="rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-bold text-white">
                = $18.50 Credit
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 5. COMPARISON TABLE */}
      <section className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          {...revealProps}
          className="rounded-[2.25rem] border border-slate-200 bg-white p-6 shadow-soft dark:border-slate-800 dark:bg-navy-900 sm:p-12"
        >
          <h2 className="text-center text-3xl font-extrabold text-navy-900 dark:text-white">
            Compare Every Detail
          </h2>
          <p className="mt-2 text-center text-sm text-slate-600 dark:text-slate-400">
            All three tiers include AES-256-GCM encryption, instant freeze controls, and PDF statements.
          </p>

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-3 pr-4">Feature</th>
                  <th className="py-3 pr-4">NovaBank VISA</th>
                  <th className="py-3 pr-4">NovaBank GOLD</th>
                  <th className="py-3">NovaBank PLATINUM</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="py-3.5 pr-4 font-semibold">Required Score</td>
                  <td className="py-3.5 pr-4">150+</td>
                  <td className="py-3.5 pr-4">300+</td>
                  <td className="py-3.5 font-bold text-[#4F46E5] dark:text-[#F5E096]">500</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold">Credit Limit</td>
                  <td className="py-3.5 pr-4">$10,000</td>
                  <td className="py-3.5 pr-4">$20,000</td>
                  <td className="py-3.5 font-bold">$40,000</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold">Rewards Rate</td>
                  <td className="py-3.5 pr-4">1.5x points</td>
                  <td className="py-3.5 pr-4">3x points</td>
                  <td className="py-3.5 font-bold">5x points</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold">Annual Fee</td>
                  <td className="py-3.5 pr-4">$0</td>
                  <td className="py-3.5 pr-4">$95</td>
                  <td className="py-3.5">$250</td>
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold">Counter-Offer Eligible</td>
                  <td className="py-3.5 pr-4">Yes</td>
                  <td className="py-3.5 pr-4">Yes (to Visa)</td>
                  <td className="py-3.5">Yes (to Gold / Visa)</td>
                </tr>
              </tbody>
            </table>
          </div>
        </motion.div>
      </section>

      {/* 6. HOW IT WORKS */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          {...revealProps}
          className="rounded-[2.25rem] bg-[#0B1230] p-8 text-white sm:p-12"
        >
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-widest text-[#D4AF37]">4 Simple Steps</span>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">From signup to active PIN in minutes</h2>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { step: '01', title: 'Apply', desc: 'Pick your preferred card and submit your profile.' },
              { step: '02', title: 'Get Scored', desc: 'Our Kafka credit engine evaluates your score instantly.' },
              { step: '03', title: 'Get Your Card', desc: 'Reveal your Luhn card number & temporary PIN once.' },
              { step: '04', title: 'Set Your PIN', desc: 'Activate your card with a custom 4-digit PIN.' },
            ].map((item) => (
              <div key={item.step} className="rounded-3xl border border-white/10 bg-white/5 p-6">
                <span className="text-xs font-extrabold tracking-widest text-[#D4AF37]">STEP {item.step}</span>
                <h3 className="mt-2 text-lg font-bold">{item.title}</h3>
                <p className="mt-1.5 text-sm text-slate-300">{item.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* 7. SECURITY, FAQ, FINAL CTA */}
      <section className="mx-auto max-w-6xl space-y-12 px-4 sm:px-6">
        {/* Security */}
        <motion.div {...revealProps} className="grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Lock,
              title: 'RS256 JWT + Rotating Refresh',
              desc: 'Short-lived in-memory access tokens paired with httpOnly rotating refresh cookies and reuse detection.',
            },
            {
              icon: ShieldCheck,
              title: 'AES-256-GCM Encryption',
              desc: 'Identity numbers, PANs, and temporary PINs are encrypted at rest and never logged in plaintext.',
            },
            {
              icon: Award,
              title: 'Step-Up Password Checks',
              desc: 'Sensitive actions like credential reveal, PIN changes, and limit requests require password confirmation.',
            },
          ].map((sec) => (
            <div
              key={sec.title}
              className="rounded-3xl border border-slate-200 bg-white p-7 shadow-soft dark:border-slate-800 dark:bg-navy-900"
            >
              <sec.icon className="h-6 w-6 text-[#4F46E5] dark:text-[#D4AF37]" />
              <h3 className="mt-3 text-lg font-bold text-navy-900 dark:text-white">{sec.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">{sec.desc}</p>
            </div>
          ))}
        </motion.div>

        {/* FAQ */}
        <motion.div id="faq" {...revealProps} className="mx-auto max-w-3xl space-y-4">
          <h2 className="text-center text-3xl font-extrabold text-navy-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="space-y-3">
            {FAQS.map((item, idx) => (
              <div
                key={item.q}
                className="rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-navy-900"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-navy-900 dark:text-white"
                >
                  {item.q}
                  <ChevronDown className={`h-4 w-4 transition ${openFaq === idx ? 'rotate-180' : ''}`} />
                </button>
                {openFaq === idx && (
                  <div className="border-t border-slate-100 px-5 py-3.5 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Contact */}
        <motion.div
          id="contact"
          {...revealProps}
          className="grid gap-8 rounded-[2.25rem] border border-slate-200 bg-white p-8 shadow-soft dark:border-slate-800 dark:bg-navy-900 md:grid-cols-2"
        >
          <div>
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#4F46E5] dark:text-[#D4AF37]">
              <Mail className="h-4 w-4" />
              Contact NovaBank
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-navy-900 dark:text-white">
              Have a question before applying?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Send us a quick note or sign in to open a tracked support ticket in your dashboard.
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              <CreditCard className="h-4 w-4 text-[#4F46E5] dark:text-[#D4AF37]" />
              support@novabank.local · +1 (800) 555-0199
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setContactSent(true);
            }}
            className="space-y-3"
          >
            <input
              type="email"
              required
              placeholder="Your email"
              className="input-field"
            />
            <textarea
              required
              rows={3}
              placeholder="How can we help?"
              className="input-field"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#0B1230] px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900 dark:bg-[#D4AF37] dark:text-[#0B1230]"
            >
              Send Message
            </button>
            {contactSent && (
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Thanks! Your message has been received by NovaBank Support.
              </p>
            )}
          </form>
        </motion.div>

        {/* Final Call to Action */}
        <motion.div
          {...revealProps}
          className="rounded-[2.25rem] bg-gradient-to-r from-[#0B1230] via-[#1B2A5A] to-[#4F46E5] p-8 text-center text-white shadow-2xl sm:p-14"
        >
          <h2 className="text-3xl font-extrabold sm:text-4xl">Ready for your NovaBank card?</h2>
          <p className="mx-auto mt-3 max-w-xl text-base text-slate-200">
            Create your account in under a minute and see which card tier you unlock today.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => handleApplyCard(selectedTier)}
              className="inline-flex items-center gap-2 rounded-2xl bg-[#D4AF37] px-7 py-3.5 text-sm font-bold text-[#0B1230] shadow-gold transition hover:bg-[#E5C65C]"
            >
              Get Started with {selectedTier}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      </section>
    </div>
  );
};
