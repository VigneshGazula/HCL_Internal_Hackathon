import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CreditCard,
  DollarSign,
  Download,
  Gift,
  KeyRound,
  RefreshCw,
  Search,
  Shield,
  Snowflake,
  TrendingUp,
} from 'lucide-react';
import { ApiError, novaBankApi } from '../lib/api';
import { formatUsd } from '../lib/validation';
import { useToast } from '../context/ToastContext';
import { Card3DWrapper } from '../components/Card3DWrapper';
import { ReauthModal } from '../components/ReauthModal';
import type { CardSummary, CardTransaction, LimitIncreaseRequest } from '../types/api';

export const CardsPage: React.FC = () => {
  const { showToast } = useToast();
  const [cards, setCards] = useState<CardSummary[]>([]);
  const [selected, setSelected] = useState<CardSummary | null>(null);
  const [transactions, setTransactions] = useState<CardTransaction[]>([]);
  const [limitRequests, setLimitRequests] = useState<LimitIncreaseRequest[]>([]);
  const [txSearch, setTxSearch] = useState('');
  const [txCategory, setTxCategory] = useState('ALL');
  const [txType, setTxType] = useState('ALL');

  const [dailyLimit, setDailyLimit] = useState(5000);
  const [monthlyLimit, setMonthlyLimit] = useState(15000);
  const [onlineEnabled, setOnlineEnabled] = useState(true);
  const [intlEnabled, setIntlEnabled] = useState(true);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  const [paymentType, setPaymentType] = useState<'MINIMUM' | 'FULL' | 'CUSTOM'>('MINIMUM');
  const [customAmount, setCustomAmount] = useState('');

  const [redeemPoints, setRedeemPoints] = useState(500);
  const [rewardType, setRewardType] = useState('STATEMENT_CREDIT');

  const [reqLimit, setReqLimit] = useState('');
  const [reqReason, setReqReason] = useState('');

  const [pendingAction, setPendingAction] = useState<null | (() => Promise<void>)>(null);
  const [reauthOpen, setReauthOpen] = useState(false);

  const loadCards = useCallback(async () => {
    try {
      const data = await novaBankApi.getMyCards();
      setCards(data);
      if (data.length > 0) {
        const current = selected ? data.find((c) => c.id === selected.id) || data[0] : data[0];
        setSelected(current);
        setDailyLimit(current.dailySpendLimitUsd);
        setMonthlyLimit(current.monthlySpendLimitUsd);
        setOnlineEnabled(current.onlineEnabled);
        setIntlEnabled(current.internationalEnabled);
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to load cards', 'error');
    }
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadCardDetails = useCallback(async (cardId: string) => {
    try {
      const [txs, lims] = await Promise.all([
        novaBankApi.getTransactions(cardId, { search: txSearch, category: txCategory, txType }),
        novaBankApi.getLimitIncreaseRequests(cardId),
      ]);
      setTransactions(txs);
      setLimitRequests(lims);
    } catch {
      // ignore
    }
  }, [txSearch, txCategory, txType]);

  useEffect(() => {
    loadCards();
  }, [loadCards]);

  useEffect(() => {
    if (selected) {
      loadCardDetails(selected.id);
    }
  }, [selected, loadCardDetails]);

  const askReauth = (action: () => Promise<void>) => {
    setPendingAction(() => action);
    setReauthOpen(true);
  };

  const runPending = async () => {
    setReauthOpen(false);
    if (pendingAction) {
      await pendingAction();
      setPendingAction(null);
    }
  };

  const handleToggleFreeze = async () => {
    if (!selected) return;
    try {
      const updated = selected.frozen
        ? await novaBankApi.unfreezeCard(selected.id)
        : await novaBankApi.freezeCard(selected.id);
      setSelected(updated);
      showToast(updated.frozen ? 'Card frozen' : 'Card unfrozen', 'success');
      loadCards();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed', 'error');
    }
  };

  const handleSaveControls = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      const updated = await novaBankApi.updateCardControls(selected.id, {
        dailySpendLimitUsd: Number(dailyLimit),
        monthlySpendLimitUsd: Number(monthlyLimit),
        onlineEnabled,
        internationalEnabled: intlEnabled,
      });
      setSelected(updated);
      showToast('Spending limits and controls updated', 'success');
      loadCards();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Failed to update controls', 'error');
    }
  };

  if (cards.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-navy-900">
        <CreditCard className="mx-auto h-10 w-10 text-slate-400" />
        <h1 className="mt-3 text-xl font-bold text-slate-900 dark:text-white">No Cards Issued Yet</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Apply for a NovaBank card to view your card controls, transactions, statements, and rewards.
        </p>
        <Link to="/apply" className="mt-5 inline-block rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white">
          Apply Now
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">My Cards &amp; Banking</h1>
        <div className="flex flex-wrap gap-2">
          {cards.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setSelected(c);
                setDailyLimit(c.dailySpendLimitUsd);
                setMonthlyLimit(c.monthlySpendLimitUsd);
                setOnlineEnabled(c.onlineEnabled);
                setIntlEnabled(c.internationalEnabled);
              }}
              className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                selected?.id === c.id
                  ? 'border-navy-900 bg-navy-900 text-white dark:border-gold-400 dark:bg-gold-500 dark:text-navy-950'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200'
              }`}
            >
              {c.cardTier} •••• {c.cardLast4} ({c.cardStatus})
            </button>
          ))}
        </div>
      </div>

      {selected && (
        <>
          {/* Summary + Visual */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <Card3DWrapper
                tier={selected.cardTier}
                size="sm"
                cardNumber={selected.maskedCardNumber}
                holderName={selected.cardStatus}
                expiry={`${String(selected.expiryMonth).padStart(2, '0')}/${String(selected.expiryYear).slice(-2)}`}
                limitUsd={selected.creditLimitUsd}
              />
              <div className="mt-4 flex flex-wrap gap-2">
                {!selected.firstLoginComplete && (
                  <Link
                    to="/activate"
                    className="rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-navy-950"
                  >
                    Complete First-Login PIN Setup
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleToggleFreeze}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                >
                  <Snowflake className="h-3.5 w-3.5" />
                  {selected.frozen ? 'Unfreeze Card' : 'Freeze Card'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    askReauth(async () => {
                      const u = await novaBankApi.reportLostCard(selected.id);
                      setSelected(u);
                      showToast('Card reported lost and locked', 'success');
                      loadCards();
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-300 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Report Lost
                </button>
                <button
                  type="button"
                  onClick={() =>
                    askReauth(async () => {
                      const rep = await novaBankApi.replaceCard(selected.id);
                      setSelected(rep);
                      showToast(`Replacement card ending ${rep.cardLast4} issued`, 'success');
                      loadCards();
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Request Replacement
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
                <span className="text-xs font-semibold uppercase text-slate-500">Credit Limit</span>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatUsd(selected.creditLimitUsd)}
                </p>
                <p className="mt-1 text-xs text-emerald-600">
                  Available Credit: {formatUsd(selected.availableCreditUsd)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
                <span className="text-xs font-semibold uppercase text-slate-500">Current Balance</span>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  ${selected.currentBalanceUsd.toFixed(2)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Min Due: ${selected.minimumDueUsd.toFixed(2)} · Due: {selected.statementDueDate || 'N/A'}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
                <span className="flex items-center gap-1 text-xs font-semibold uppercase text-slate-500">
                  <Award className="h-3.5 w-3.5 text-gold-500" />
                  Reward Points
                </span>
                <p className="mt-1 text-2xl font-extrabold text-slate-900 dark:text-white">
                  {selected.rewardPoints.toLocaleString()} pts
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Worth ${(selected.rewardPoints / 100).toFixed(2)} in statement credits
                </p>
              </div>
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
                <div>
                  <span className="text-xs font-semibold uppercase text-slate-500">Monthly Statement</span>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    Download your official simulated PDF statement.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => novaBankApi.downloadStatementPdf(selected.id)}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Statement PDF
                </button>
              </div>
            </div>
          </div>

          {/* Controls, PIN Change, Bill Pay, Rewards, Limit Increase */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Spending Limits & Toggles */}
            <form onSubmit={handleSaveControls} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Shield className="h-4 w-4 text-navy-900 dark:text-gold-400" />
                Spending Limits &amp; Channel Controls
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Daily Limit (USD)</label>
                  <input
                    type="number"
                    min={100}
                    value={dailyLimit}
                    onChange={(e) => setDailyLimit(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Monthly Limit (USD)</label>
                  <input
                    type="number"
                    min={100}
                    value={monthlyLimit}
                    onChange={(e) => setMonthlyLimit(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-5 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={onlineEnabled} onChange={(e) => setOnlineEnabled(e.target.checked)} />
                  Online Purchases
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={intlEnabled} onChange={(e) => setIntlEnabled(e.target.checked)} />
                  International Use
                </label>
              </div>
              <button type="submit" className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950">
                Save Controls
              </button>
            </form>

            {/* Change PIN */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askReauth(async () => {
                  try {
                    await novaBankApi.changeActivePin(selected.id, { currentPin, newPin, confirmPin });
                    setCurrentPin('');
                    setNewPin('');
                    setConfirmPin('');
                    showToast('Card PIN updated successfully', 'success');
                  } catch (err) {
                    showToast(err instanceof ApiError ? err.message : 'Failed to change PIN', 'error');
                  }
                });
              }}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900"
            >
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <KeyRound className="h-4 w-4 text-navy-900 dark:text-gold-400" />
                Change Card PIN
              </h2>
              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  placeholder="Current PIN"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                />
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="New 4-digit PIN"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                />
                <input
                  type="password"
                  maxLength={4}
                  required
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="Confirm PIN"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                />
              </div>
              <button type="submit" className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950">
                Change PIN
              </button>
            </form>

            {/* Bill Payment */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                askReauth(async () => {
                  try {
                    await novaBankApi.payBill(selected.id, {
                      paymentType,
                      customAmountUsd: paymentType === 'CUSTOM' ? Number(customAmount) : undefined,
                    });
                    showToast('Simulated bill payment processed', 'success');
                    loadCards();
                    loadCardDetails(selected.id);
                  } catch (err) {
                    showToast(err instanceof ApiError ? err.message : 'Payment failed', 'error');
                  }
                });
              }}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900"
            >
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <DollarSign className="h-4 w-4 text-emerald-600" />
                Pay Card Bill (Simulated)
              </h2>
              <div className="flex flex-wrap gap-2">
                {(['MINIMUM', 'FULL', 'CUSTOM'] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setPaymentType(pt)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                      paymentType === pt ? 'border-navy-900 bg-navy-900 text-white dark:border-gold-400 dark:bg-gold-500 dark:text-navy-950' : 'border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {pt === 'MINIMUM' ? `Minimum ($${selected.minimumDueUsd.toFixed(2)})` : pt === 'FULL' ? `Full ($${selected.currentBalanceUsd.toFixed(2)})` : 'Custom'}
                  </button>
                ))}
              </div>
              {paymentType === 'CUSTOM' && (
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Amount USD"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                />
              )}
              <button type="submit" className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700">
                Submit Payment
              </button>
            </form>

            {/* Rewards & Limit Increase */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Gift className="h-4 w-4 text-gold-500" />
                Redeem Rewards &amp; Limit Increase
              </h2>
              <div className="flex flex-wrap gap-2">
                <input
                  type="number"
                  min={100}
                  step={100}
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(Number(e.target.value))}
                  className="w-28 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                />
                <select
                  value={rewardType}
                  onChange={(e) => setRewardType(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                >
                  <option value="STATEMENT_CREDIT">Statement Credit</option>
                  <option value="TRAVEL_MILES">Travel Miles</option>
                  <option value="GIFT_VOUCHER">Gift Voucher</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await novaBankApi.redeemRewards(selected.id, { points: redeemPoints, rewardType });
                      showToast('Rewards redeemed!', 'success');
                      loadCards();
                    } catch (err) {
                      showToast(err instanceof ApiError ? err.message : 'Redemption failed', 'error');
                    }
                  }}
                  className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
                >
                  Redeem
                </button>
              </div>

              <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
                  <TrendingUp className="h-3.5 w-3.5" />
                  Request Credit Limit Increase
                </h3>
                <div className="mt-2 flex flex-wrap gap-2">
                  <input
                    type="number"
                    value={reqLimit}
                    onChange={(e) => setReqLimit(e.target.value)}
                    placeholder="New Limit USD"
                    className="w-36 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  />
                  <input
                    value={reqReason}
                    onChange={(e) => setReqReason(e.target.value)}
                    placeholder="Reason (e.g., Salary increase)"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      askReauth(async () => {
                        try {
                          await novaBankApi.requestLimitIncrease(selected.id, {
                            requestedLimitUsd: Number(reqLimit),
                            reason: reqReason,
                          });
                          setReqLimit('');
                          setReqReason('');
                          showToast('Limit increase request submitted', 'success');
                          loadCardDetails(selected.id);
                        } catch (err) {
                          showToast(err instanceof ApiError ? err.message : 'Request failed', 'error');
                        }
                      })
                    }
                    className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white dark:bg-gold-500 dark:text-navy-950"
                  >
                    Submit
                  </button>
                </div>
                {limitRequests.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500">
                    Latest request: {formatUsd(limitRequests[0].requestedLimitUsd)} — <strong>{limitRequests[0].status}</strong>
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Transactions */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-navy-900">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Transactions</h2>
              <div className="flex flex-wrap gap-2">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                  <input
                    value={txSearch}
                    onChange={(e) => setTxSearch(e.target.value)}
                    placeholder="Search merchant..."
                    className="rounded-xl border border-slate-300 py-1.5 pl-8 pr-3 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                  />
                </div>
                <select
                  value={txCategory}
                  onChange={(e) => setTxCategory(e.target.value)}
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                >
                  <option value="ALL">All Categories</option>
                  <option value="DINING">Dining</option>
                  <option value="GROCERIES">Groceries</option>
                  <option value="SUBSCRIPTIONS">Subscriptions</option>
                  <option value="TRAVEL">Travel</option>
                  <option value="TRANSPORT">Transport</option>
                  <option value="PAYMENT">Payment</option>
                </select>
                <select
                  value={txType}
                  onChange={(e) => setTxType(e.target.value)}
                  className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-navy-950 dark:text-white"
                >
                  <option value="ALL">All Types</option>
                  <option value="PURCHASE">Purchases</option>
                  <option value="PAYMENT">Payments</option>
                </select>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                  <tr>
                    <th className="py-2 pr-4">Date</th>
                    <th className="py-2 pr-4">Merchant</th>
                    <th className="py-2 pr-4">Category</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-4 text-xs text-slate-500">{new Date(tx.occurredAt).toLocaleDateString()}</td>
                      <td className="py-2.5 pr-4 font-semibold text-slate-900 dark:text-white">{tx.merchant}</td>
                      <td className="py-2.5 pr-4 text-xs">{tx.category}</td>
                      <td className="py-2.5 pr-4 text-xs">{tx.txType}</td>
                      <td className="py-2.5 text-right font-mono font-semibold">
                        {tx.txType === 'PAYMENT' ? '-' : ''}${tx.amountUsd.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                  {transactions.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-xs text-slate-500">
                        No transactions match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <ReauthModal
        open={reauthOpen}
        onVerified={runPending}
        onCancel={() => {
          setReauthOpen(false);
          setPendingAction(null);
        }}
      />
    </div>
  );
};
