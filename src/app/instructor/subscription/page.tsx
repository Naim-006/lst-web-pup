'use client';

import { FormEvent, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { getSupabaseBrowser } from '@/lib/supabaseBrowser';

type Plan = {
  id: string;
  name: string;
  price: number;
  duration_months: number;
  max_pupils: number | null;
  is_free_tier: boolean;
  is_active: boolean;
  features: unknown;
  sort_order: number | null;
};

type SubRow = {
  id: string;
  plan_id: string | null;
  plan_type: string | null;
  amount: number | null;
  start_date: string | null;
  end_date: string | null;
  status: string | null;
  payment_status: string | null;
  queued: boolean | null;
  created_at: string | null;
};

type PaymentRow = {
  id: string;
  amount: number | null;
  status: string | null;
  payment_method: string | null;
  payment_date: string | null;
  description: string | null;
  txn_id: string | null;
  created_at: string | null;
};

type Profile = { id: string; role: string | null; full_name: string | null; email: string | null };

type ViewState =
  | { kind: 'loading' }
  | { kind: 'signed_out' }
  | { kind: 'forbidden'; email?: string }
  | { kind: 'ready' }
  | { kind: 'error'; message: string };

type Tone = 'green' | 'amber' | 'red' | 'blue';

type PlanConfirm = {
  kind: 'plan';
  plan: Plan;
  mode: 'subscribe' | 'switch' | 'renew' | 'renew-now';
  free: boolean;
  reactivates: boolean;
  isDowngrade: boolean;
  isUpgrade: boolean;
  credit: number;
  due: number;
};

type ConfirmState =
  | PlanConfirm
  | { kind: 'cancel'; subId: string; endDate: string | null; planName: string }
  | { kind: 'cancel-queued'; planName: string }
  | null;

const GRACE_MS = 3 * 24 * 60 * 60 * 1000;
const PENDING_WINDOW_MS = 15 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function fmtDate(v?: string | null) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtMoney(v?: number | null) {
  if (v == null || Number.isNaN(Number(v))) return '—';
  return `£${Number(v).toFixed(2)}`;
}

function isFreePlan(plan: Plan) {
  return plan.is_free_tier || Number(plan.price) === 0 || plan.name.toLowerCase().includes('free');
}

function toneClasses(tone: Tone) {
  switch (tone) {
    case 'green':
      return 'bg-green-50 border-green-200 text-green-800';
    case 'amber':
      return 'bg-amber-50 border-amber-200 text-amber-800';
    case 'red':
      return 'bg-red-50 border-red-200 text-red-700';
    default:
      return 'bg-blue-50 border-blue-200 text-blue-800';
  }
}

function statusBadgeClasses(tone: Tone) {
  switch (tone) {
    case 'green':
      return 'bg-green-100 text-green-700';
    case 'amber':
      return 'bg-amber-100 text-amber-700';
    case 'red':
      return 'bg-red-100 text-red-700';
    default:
      return 'bg-blue-100 text-blue-700';
  }
}

/**
 * Mirrors the app's `_load` ranking so the "current" row is the same one the
 * mobile app shows. A queued change is only current once its start date has
 * arrived and it is still inside its 3-day pay-to-continue grace.
 */
function pickCurrentSub(subs: SubRow[]): SubRow | null {
  const now = Date.now();
  let best = -1;
  let pick: SubRow | null = null;
  for (const s of subs) {
    let rank = 0;
    if (s.queued === true) {
      const start = s.start_date ? new Date(s.start_date).getTime() : NaN;
      if (Number.isNaN(start) || start > now) continue;
      if (now >= start + GRACE_MS) continue;
      rank = 3;
    } else if (s.status === 'pending') {
      rank = 5;
    } else if (s.status === 'active') {
      const end = s.end_date ? new Date(s.end_date).getTime() : NaN;
      rank = !Number.isNaN(end) && end > now ? 4 : 1;
    } else if (s.status === 'cancelled') {
      const end = s.end_date ? new Date(s.end_date).getTime() : NaN;
      rank = !Number.isNaN(end) && end > now ? 3 : 1;
    } else if (s.status === 'revoked') {
      rank = 2;
    } else {
      rank = 1;
    }
    if (rank > best) {
      best = rank;
      pick = s;
    }
  }
  return pick;
}

async function readFnError(error: unknown): Promise<string> {
  const anyErr = error as any;
  try {
    const ctx = anyErr?.context;
    if (ctx && typeof ctx.json === 'function') {
      const body = await ctx.json();
      if (body?.error) return String(body.error);
      if (body?.message) return String(body.message);
    }
  } catch {
    // ignore and fall back to the error message
  }
  return String(anyErr?.message || 'Request failed. Please try again.');
}

export default function InstructorSubscriptionPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[var(--bg)] flex items-center justify-center text-[var(--text-secondary)]">
          Loading subscription settings…
        </main>
      }
    >
      <InstructorSubscriptionContent />
    </Suspense>
  );
}

function InstructorSubscriptionContent() {
  const supabase = useMemo(() => getSupabaseBrowser(), []);
  const searchParams = useSearchParams();

  const [view, setView] = useState<ViewState>({ kind: 'loading' });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [selectedPayment, setSelectedPayment] = useState<PaymentRow | null>(null);
  const [verifyState, setVerifyState] = useState<'idle' | 'checking' | 'ok' | 'failed'>('idle');
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  const loadAll = useCallback(
    async (userId: string) => {
      const [
        { data: planData, error: planErr },
        { data: subData, error: subErr },
        { data: payData, error: payErr },
        { data: profileData, error: profileErr },
      ] = await Promise.all([
        supabase
          .from('subscription_plans')
          .select('id,name,price,duration_months,max_pupils,is_free_tier,is_active,features,sort_order')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('price', { ascending: true }),
        supabase
          .from('instructor_subscriptions')
          .select('id,plan_id,plan_type,amount,start_date,end_date,status,payment_status,queued,created_at')
          .eq('instructor_id', userId)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase
          .from('instructor_payments')
          .select('id,amount,status,payment_method,payment_date,description,txn_id,created_at')
          .eq('instructor_id', userId)
          .order('created_at', { ascending: false })
          .limit(30),
        supabase.from('profiles').select('id,role,full_name,email').eq('id', userId).maybeSingle(),
      ]);

      if (planErr) throw planErr;
      if (subErr) throw subErr;
      if (payErr) throw payErr;
      if (profileErr) throw profileErr;

      const p = (profileData as Profile | null) ?? null;
      if (!p || p.role !== 'instructor') {
        setProfile(p);
        setView({ kind: 'forbidden', email: p?.email ?? undefined });
        return;
      }

      setProfile(p);
      setPlans(((planData as Plan[] | null) ?? []).filter((x) => x.is_active));
      setSubs((subData as SubRow[] | null) ?? []);
      setPayments((payData as PaymentRow[] | null) ?? []);
      setView({ kind: 'ready' });
    },
    [supabase],
  );

  useEffect(() => {
    if (searchParams.get('checkout') === 'cancelled') {
      setNotice('Checkout was cancelled. No payment was taken.');
    }
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const user = data.session?.user;
        if (!mounted) return;
        if (!user) {
          setView({ kind: 'signed_out' });
          return;
        }
        await loadAll(user.id);
      } catch (e: any) {
        if (!mounted) return;
        setView({ kind: 'error', message: e?.message || 'Could not load subscription settings.' });
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setProfile(null);
        setPlans([]);
        setSubs([]);
        setPayments([]);
        setView({ kind: 'signed_out' });
      }
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [supabase, loadAll]);

  const currentSub = useMemo(() => pickCurrentSub(subs), [subs]);

  const now = Date.now();
  const status = String(currentSub?.status || '');
  const paymentStatus = String(currentSub?.payment_status || '');
  const endMs = currentSub?.end_date ? new Date(currentSub.end_date).getTime() : NaN;
  const startMs = currentSub?.start_date ? new Date(currentSub.start_date).getTime() : NaN;

  const isPending = status === 'pending' && paymentStatus !== 'queued_downgrade';
  const isCancelled = status === 'cancelled' && !Number.isNaN(endMs) && endMs > now;
  const isRevoked = status === 'revoked';
  const rejectedFailed = status === 'rejected' && paymentStatus === 'failed';

  const effectiveQueued =
    status === 'pending' &&
    paymentStatus === 'queued_downgrade' &&
    !Number.isNaN(startMs) &&
    startMs <= now &&
    now < startMs + GRACE_MS;

  const inGrace =
    (status === 'active' && !Number.isNaN(endMs) && endMs <= now && now < endMs + GRACE_MS) ||
    effectiveQueued;

  const graceEndMs = effectiveQueued
    ? startMs + GRACE_MS
    : status === 'active' && !Number.isNaN(endMs) && endMs <= now
      ? endMs + GRACE_MS
      : null;
  const graceDaysLeft = graceEndMs == null ? 0 : Math.max(0, Math.min(3, Math.ceil((graceEndMs - now) / DAY_MS)));

  const showRenew =
    status === 'cancelled' ||
    isRevoked ||
    rejectedFailed ||
    (status === 'active' && !Number.isNaN(endMs) && endMs <= now) ||
    effectiveQueued;
  const showActive = status === 'active' && !Number.isNaN(endMs) && endMs > now;

  const currentPlan = plans.find((p) => p.id === currentSub?.plan_id) ?? null;
  const currentPlanPrice = currentPlan ? Number(currentPlan.price) || 0 : Number(currentSub?.amount) || 0;
  const planName = currentSub?.plan_type || currentPlan?.name || (currentSub ? 'Active Plan' : 'No active plan');
  const nextBilling = currentSub?.end_date ? fmtDate(currentSub.end_date) : '—';
  const graceEndDate = graceEndMs != null ? fmtDate(new Date(graceEndMs).toISOString()) : null;

  const freeTierUsed = subs.some((s) => {
    const plan = plans.find((p) => p.id === s.plan_id);
    if (plan?.is_free_tier) return true;
    const t = String(s.plan_type || '').toLowerCase();
    return t === 'free trial' || t === 'free';
  });
  const freePlan = plans.find(isFreePlan) ?? null;
  const paidPlans = plans.filter((p) => !isFreePlan(p));

  const queuedChange =
    subs.find((s) => {
      if (!(s.queued === true && s.status === 'pending')) return false;
      const start = s.start_date ? new Date(s.start_date).getTime() : NaN;
      if (Number.isNaN(start)) return true;
      return start > now;
    }) ?? null;

  const badge = (() => {
    if (!currentSub) return { label: 'No subscription selected', tone: 'blue' as Tone };
    if (showActive) return { label: 'Active', tone: 'green' as Tone };
    if (inGrace) return { label: 'Grace Period — Pay to Continue', tone: 'amber' as Tone };
    if (isPending) return { label: 'Awaiting Confirmation', tone: 'amber' as Tone };
    if (isCancelled) return { label: `Active until ${nextBilling}`, tone: 'amber' as Tone };
    if (isRevoked) return { label: 'Ended', tone: 'red' as Tone };
    if (status === 'rejected') {
      if (paymentStatus === 'expired') return { label: 'Payment Window Expired', tone: 'red' as Tone };
      if (paymentStatus === 'cancelled') return { label: 'Replaced by Newer Checkout', tone: 'red' as Tone };
      if (paymentStatus === 'cancelled_by_user') return { label: 'Payment Cancelled', tone: 'red' as Tone };
      return { label: 'Pay Again Available', tone: 'red' as Tone };
    }
    return { label: 'Inactive', tone: 'red' as Tone };
  })();

  const rejectedMsg = (() => {
    switch (paymentStatus) {
      case 'expired':
        return 'Your payment window (15 minutes) expired before the payment was completed. No payment was taken — you return to your previous plan.';
      case 'cancelled':
        return 'This payment attempt was replaced by a newer checkout. No payment was taken.';
      case 'cancelled_by_user':
        return 'You cancelled this payment. No payment was taken — you return to your previous plan.';
      case 'failed':
        return 'Your payment failed to complete. Use Pay Again below to try again.';
      default:
        return 'Your payment was not confirmed. No payment was taken.';
    }
  })();

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setBusy('signin');
    setError(null);
    setNotice(null);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) throw signInErr;
      const user = data.user;
      if (!user) throw new Error('Sign in failed.');
      await loadAll(user.id);
    } catch (e: any) {
      setError(e?.message || 'Could not sign in.');
    } finally {
      setBusy(null);
    }
  }

  async function signOut() {
    setBusy('signout');
    setError(null);
    setNotice(null);
    await supabase.auth.signOut();
    setView({ kind: 'signed_out' });
    setBusy(null);
  }

  async function refresh() {
    if (!profile?.id) return;
    setBusy('refresh');
    setError(null);
    try {
      await loadAll(profile.id);
      setNotice('Status refreshed.');
    } catch (e: any) {
      setError(e?.message || 'Could not refresh.');
    } finally {
      setBusy(null);
    }
  }

  async function verifyPayment() {
    if (!profile?.id) return;
    const pending = subs.find((s) => s.status === 'pending' && !s.queued);
    if (!pending) {
      setVerifyState('idle');
      setVerifyMsg('No pending subscription payment to verify. Status refreshed.');
      await loadAll(profile.id);
      return;
    }
    setVerifyState('checking');
    setVerifyMsg('Checking payment status with Stripe...');
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('verify-subscription-payment', {
        body: { subscription_id: pending.id },
      });
      if (fnErr) throw new Error(await readFnError(fnErr));
      await loadAll(profile.id);
      const st = String((data as any)?.status || (data as any)?.state || '');
      if (st === 'active' || (data as any)?.activated === true) {
        setVerifyState('ok');
        setVerifyMsg('Payment confirmed. Your subscription is active.');
      } else if (st === 'failed' || st === 'rejected' || st === 'expired') {
        setVerifyState('failed');
        setVerifyMsg('Payment was not confirmed. No payment was taken.');
      } else {
        setVerifyState('idle');
        setVerifyMsg('Payment is still pending confirmation. If you just paid, wait a moment and check again.');
      }
    } catch (e: any) {
      setVerifyState('failed');
      setVerifyMsg(e?.message || 'Could not verify payment right now.');
    }
  }

  async function startCheckout(planId: string) {
    setBusy(`checkout:${planId}`);
    setError(null);
    setNotice(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('create-checkout-session', {
        body: { plan_id: planId, cancel_path: '/instructor/subscription?checkout=cancelled' },
      });
      if (fnErr) throw new Error(await readFnError(fnErr));

      if (data?.switched || data?.no_charge) {
        setNotice((data?.message as string) || 'Plan updated successfully.');
        if (profile?.id) await loadAll(profile.id);
        return;
      }
      if (data?.queued) {
        setNotice((data?.message as string) || 'Plan change scheduled.');
        if (profile?.id) await loadAll(profile.id);
        return;
      }
      if (data?.error) throw new Error(String(data.error));

      const url = data?.url as string | undefined;
      if (!url) throw new Error('Checkout link was not returned.');
      window.location.href = url;
    } catch (e: any) {
      setError(e?.message || 'Could not start checkout.');
    } finally {
      setBusy(null);
    }
  }

  async function activateFreeTrial() {
    setBusy('free');
    setError(null);
    setNotice(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('activate-free-trial');
      if (fnErr) throw new Error(await readFnError(fnErr));
      if (data?.success === true) {
        setNotice('Free plan activated. You can return to the app and refresh status.');
        if (profile?.id) await loadAll(profile.id);
      } else {
        setError((data?.error as string) || 'Could not activate free plan.');
      }
    } catch (e: any) {
      setError(e?.message || 'Could not activate free plan.');
    } finally {
      setBusy(null);
    }
  }

  async function cancelSubscription(subId: string) {
    if (!profile?.id) return;
    setBusy('cancel');
    setError(null);
    setNotice(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('cancel-subscription', {
        body: { subscription_id: subId },
      });
      if (fnErr) throw new Error(await readFnError(fnErr));
      if (data?.success === true) {
        setNotice('Subscription cancelled. You keep access until the end of your current period.');
        await loadAll(profile.id);
      } else {
        throw new Error((data?.error as string) || 'Could not cancel subscription.');
      }
    } catch (e: any) {
      setError(e?.message || 'Could not cancel subscription.');
    } finally {
      setBusy(null);
      setConfirmState(null);
    }
  }

  async function cancelQueuedPlan() {
    if (!profile?.id) return;
    setBusy('cancel-queued');
    setError(null);
    setNotice(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('cancel-queued-plan');
      if (fnErr) throw new Error(await readFnError(fnErr));
      if (data?.cancelled === true) {
        setNotice('Scheduled plan change cancelled. Your current plan continues unchanged.');
        await loadAll(profile.id);
      } else {
        setNotice((data?.message as string) || 'No scheduled plan change to cancel.');
        await loadAll(profile.id);
      }
    } catch (e: any) {
      setError(e?.message || 'Could not cancel the scheduled plan change.');
    } finally {
      setBusy(null);
      setConfirmState(null);
    }
  }

  function openPlanConfirm(plan: Plan, mode: 'subscribe' | 'switch' | 'renew' | 'renew-now') {
    const free = isFreePlan(plan);
    const newPrice = Number(plan.price) || 0;

    // Only an in-date subscription can be switched/reactivated/renewed-now.
    const hasCovering = showActive && !!currentSub;
    const samePlan = currentSub?.plan_id === plan.id;
    const switching = !!currentSub && hasCovering && !samePlan && mode === 'switch';
    const reactivates = isCancelled && samePlan;
    const renewNow = mode === 'renew-now' && showActive && samePlan;

    let credit = 0;
    let isDowngrade = false;
    let isUpgrade = false;

    if ((switching || renewNow) && currentSub) {
      const oldPrice = Number(currentSub.amount) || currentPlanPrice;
      const s = currentSub.start_date ? new Date(currentSub.start_date).getTime() : now;
      const e = currentSub.end_date ? new Date(currentSub.end_date).getTime() : now;
      const oldDays = Math.max(1, Math.round((e - s) / DAY_MS));
      const remainingDays = Math.max(0, Math.min(oldDays, Math.ceil((e - now) / DAY_MS)));
      credit = switching ? oldPrice * (remainingDays / oldDays) : 0;
      isDowngrade = switching && newPrice < oldPrice;
      isUpgrade = switching && newPrice >= oldPrice;
    }

    const due = Math.max(0, newPrice - credit);

    setConfirmState({
      kind: 'plan',
      plan,
      mode,
      free,
      reactivates,
      isDowngrade,
      isUpgrade,
      credit,
      due,
    });
  }

  async function runPlanConfirm(c: PlanConfirm) {
    setConfirmState(null);
    if (c.free || c.reactivates) {
      if (c.free) {
        await activateFreeTrial();
      } else {
        // Reactivating a cancelled same-plan row with remaining time: the
        // backend handles this with no charge via create-checkout-session.
        await startCheckout(c.plan.id);
      }
      return;
    }
    await startCheckout(c.plan.id);
  }

  const actionLabelFor = (plan: Plan) => {
    if (currentSub?.plan_id === plan.id) return 'Current';
    if (!currentSub) return 'Subscribe';
    return showActive ? 'Switch' : 'Renew';
  };

  const cardBusy = busy !== null;

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 py-8 sm:py-12">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--sunset)] mb-2">Lesson Tracker Pro</p>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Instructor subscription</h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2">
              Manage your instructor subscription using the same account you use in the app.
            </p>
          </div>
          <Link href="/instructor" className="btn-secondary px-4 py-2.5 text-sm hidden sm:inline-flex">
            Back
          </Link>
        </div>

        {notice && (
          <div className="mb-4 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
            {notice}
          </div>
        )}
        {error && (
          <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {view.kind === 'loading' && (
          <div className="glass rounded-[24px] p-8 text-center text-[var(--text-secondary)]">
            Loading subscription settings…
          </div>
        )}

        {view.kind === 'error' && (
          <div className="glass rounded-[24px] p-8">
            <p className="text-red-700 font-medium">{view.message}</p>
          </div>
        )}

        {view.kind === 'signed_out' && (
          <div className="max-w-md glass rounded-[24px] p-6 sm:p-8">
            <h2 className="text-xl font-bold mb-2">Sign in</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6">Use your instructor email and password.</p>
            <form onSubmit={signIn} className="space-y-4">
              <label className="block">
                <span className="text-sm font-medium">Email</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--sunset)]/20"
                  autoComplete="email"
                />
              </label>
              <label className="block">
                <span className="text-sm font-medium">Password</span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border)] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--sunset)]/20"
                  autoComplete="current-password"
                />
              </label>
              <button
                type="submit"
                disabled={busy === 'signin'}
                className="btn-primary w-full justify-center px-6 py-3 disabled:opacity-60"
              >
                {busy === 'signin' ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>
        )}

        {view.kind === 'forbidden' && (
          <div className="max-w-lg glass rounded-[24px] p-6 sm:p-8">
            <h2 className="text-xl font-bold mb-2">Instructor account required</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6">
              This page is only for instructor subscriptions.{' '}
              {view.email ? `Signed in as ${view.email}.` : ''}
            </p>
            <button onClick={signOut} className="btn-secondary px-5 py-3">
              Sign out
            </button>
          </div>
        )}

        {view.kind === 'ready' && profile && (
          <div className="grid lg:grid-cols-[1.05fr_0.95fr] gap-6">
            <section className="space-y-6">
              {/* Current plan card — mirrors the app's Current Plan card */}
              <div className="glass rounded-[24px] p-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-sm text-[var(--text-secondary)]">Signed in as</p>
                    <p className="font-semibold">{profile.full_name || profile.email || 'Instructor'}</p>
                    <p className="text-sm text-[var(--text-secondary)]">{profile.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={refresh}
                      disabled={busy === 'refresh'}
                      className="btn-secondary px-4 py-2.5 text-sm disabled:opacity-60"
                    >
                      {busy === 'refresh' ? 'Refreshing…' : 'Refresh'}
                    </button>
                    <button
                      onClick={signOut}
                      disabled={busy === 'signout'}
                      className="btn-ghost px-4 py-2.5 text-sm disabled:opacity-60"
                    >
                      Sign out
                    </button>
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 flex-wrap">
                  <p className="text-xs font-bold uppercase tracking-wide text-[var(--text-muted)]">Current Plan</p>
                  <span className={`text-[11px] font-bold px-3 py-1 rounded-full ${statusBadgeClasses(badge.tone)}`}>
                    {badge.label}
                  </span>
                </div>

                <div className="mt-3 flex items-center gap-3">
                  <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-[var(--sunset)] to-[var(--sunset-bright,var(--sunset))] flex items-center justify-center text-white font-black">
                    ★
                  </div>
                  <div className="min-w-0">
                    <p className="text-lg font-bold truncate">{planName}</p>
                    <p className="text-sm font-semibold text-[var(--sunset)]">
                      {currentPlanPrice > 0 ? `${fmtMoney(currentPlanPrice)}/mo` : 'Free'}
                    </p>
                  </div>
                </div>

                <div className={`mt-4 rounded-2xl border px-4 py-4 ${toneClasses(badge.tone)}`}>
                  <p className="font-semibold text-sm">{badge.label}</p>

                  {inGrace && (
                    <p className="text-sm mt-1 opacity-90">
                      {effectiveQueued
                        ? `Your scheduled plan change has taken effect — you are now on ${planName}. Pay to continue within ${graceDaysLeft} more ${graceDaysLeft === 1 ? 'day' : 'days'} to keep access. If you do not pay within 3 days, access is blocked.`
                        : `Your plan period has ended. You have ${graceDaysLeft} more ${graceDaysLeft === 1 ? 'day' : 'days'} of grace to pay to continue and keep access. If you do not pay within 3 days, your subscription is cancelled and access is blocked.`}
                    </p>
                  )}

                  {!inGrace && isPending && (
                    <p className="text-sm mt-1 opacity-90">
                      Please complete your payment within 15 minutes of starting checkout. Your plan activates only after Stripe confirms the payment. If the window passes, no payment is taken and you stay on your previous plan.
                    </p>
                  )}

                  {!inGrace && !isPending && status === 'rejected' && (
                    <p className="text-sm mt-1 opacity-90">{rejectedMsg}</p>
                  )}

                  {!inGrace && !isPending && status !== 'rejected' && showActive && (
                    <p className="text-sm mt-1 opacity-90">
                      Your subscription is active. Payment method: Stripe.
                    </p>
                  )}

                  {!inGrace && !isPending && status !== 'rejected' && isCancelled && (
                    <p className="text-sm mt-1 opacity-90">
                      Subscription is cancelled but still valid until the end date. You can renew at any time.
                    </p>
                  )}

                  {!inGrace && !isPending && status !== 'rejected' && isRevoked && (
                    <p className="text-sm mt-1 opacity-90">
                      This subscription was ended by an administrator. Choose a plan below to continue.
                    </p>
                  )}

                  {!currentSub && (
                    <p className="text-sm mt-1 opacity-90">
                      No subscription has been set up yet. Choose a plan below. If your free trial is still available, the normal free-trial rules apply.
                    </p>
                  )}

                  {currentSub && (showActive || isCancelled || effectiveQueued) && (
                    <p className="text-sm mt-2">
                      {inGrace && graceEndDate ? 'Grace ends' : isCancelled ? 'Access until' : 'Next billing'}:{' '}
                      <span className="font-medium">
                        {inGrace && graceEndDate ? graceEndDate : nextBilling}
                      </span>
                    </p>
                  )}
                </div>

                {/* Renew / Cancel actions — same semantics as the app */}
                <div className="mt-4 flex flex-wrap gap-2">
                  {showActive && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentSub) return;
                        const plan = plans.find((p) => p.id === currentSub.plan_id) ?? currentPlan;
                        if (!plan) {
                          setError('Could not find the current plan details. Refresh and try again.');
                          return;
                        }
                        openPlanConfirm(plan, 'renew-now');
                      }}
                      disabled={cardBusy}
                      className="inline-flex items-center rounded-xl bg-[var(--sunset)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      Renew Subscription
                    </button>
                  )}

                  {showActive && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!currentSub) return;
                        setConfirmState({
                          kind: 'cancel',
                          subId: currentSub.id,
                          endDate: currentSub.end_date,
                          planName,
                        });
                      }}
                      disabled={cardBusy}
                      className="inline-flex items-center rounded-xl border border-[var(--warning,#d97706)] px-4 py-2 text-sm font-semibold text-[var(--warning,#d97706)] disabled:opacity-60"
                    >
                      Cancel Subscription
                    </button>
                  )}

                  {showRenew && (
                    <button
                      type="button"
                      onClick={() => {
                        const plan = currentPlan ?? paidPlans[0] ?? freePlan;
                        if (!plan) {
                          setError('No plan is available to renew. Please refresh.');
                          return;
                        }
                        openPlanConfirm(plan, 'renew');
                      }}
                      disabled={cardBusy}
                      className="inline-flex items-center rounded-xl bg-[var(--sunset)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                    >
                      {inGrace ? 'Pay to Continue' : rejectedFailed ? 'Pay Again' : 'Renew Subscription'}
                    </button>
                  )}

                  {isPending && !effectiveQueued && (
                    <button
                      type="button"
                      onClick={verifyPayment}
                      disabled={verifyState === 'checking'}
                      className="inline-flex items-center rounded-xl border border-[var(--warning,#d97706)] px-4 py-2 text-sm font-semibold text-[var(--warning,#d97706)] disabled:opacity-60"
                    >
                      {verifyState === 'checking' ? 'Checking payment…' : 'Check payment status'}
                    </button>
                  )}
                </div>

                {!showActive && !showRenew && !isPending && (
                  <p className="text-sm text-[var(--text-secondary)] mt-3">
                    Choose a plan below to start or restore access.
                  </p>
                )}

                <p className="text-xs text-[var(--text-muted)] mt-4">
                  After payment or plan changes, return to the Lesson Tracker app and tap{' '}
                  <span className="font-medium">Refresh status</span>.
                </p>
              </div>

              {/* Scheduled plan change card — mirrors the app */}
              {queuedChange && (
                <div className="glass rounded-[24px] p-5" style={{ borderColor: 'var(--sunset)' }}>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-secondary)]">Scheduled Plan Change</p>
                      <p className="font-bold text-lg">{queuedChange.plan_type || 'New plan'}</p>
                      <p className="text-sm text-[var(--text-muted)] mt-1">
                        No payment has been taken. Your current plan continues until your current period ends; from{' '}
                        {queuedChange.start_date ? fmtDate(queuedChange.start_date) : 'that point'} you move to{' '}
                        {queuedChange.plan_type || 'the new plan'} at{' '}
                        {queuedChange.amount != null ? `${fmtMoney(queuedChange.amount)}/mo` : 'no charge'}, charged at your next renewal.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmState({ kind: 'cancel-queued', planName: queuedChange.plan_type || 'the scheduled plan' })
                      }
                      disabled={cardBusy}
                      className="shrink-0 text-xs text-[var(--sunset)] font-semibold disabled:opacity-60"
                    >
                      Cancel Scheduled Change
                    </button>
                  </div>
                </div>
              )}

              {/* Plans */}
              <div id="plans" className="glass rounded-[24px] p-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-bold mb-1">Available Plans</h2>
                    <p className="text-sm text-[var(--text-secondary)]">
                      Switch up or down at any time. Paid plans are completed securely through Stripe.
                    </p>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] whitespace-nowrap">
                    {plans.length} plan{plans.length === 1 ? '' : 's'}
                  </p>
                </div>

                {freePlan && !freeTierUsed && (
                  <div className="mt-4 rounded-2xl border border-[var(--border)] bg-white/70 p-5">
                    <div className="flex items-start justify-between gap-3 flex-wrap">
                      <div>
                        <p className="font-bold text-lg">{freePlan.name}</p>
                        <p className="text-sm text-[var(--text-secondary)] mt-1">
                          One-time free plan
                          {freePlan.max_pupils ? ` · up to ${freePlan.max_pupils} pupils` : ' · unlimited pupils'}
                        </p>
                      </div>
                      <p className="text-xl font-black text-[var(--sunset)]">Free</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openPlanConfirm(freePlan, 'subscribe')}
                      disabled={cardBusy}
                      className="btn-secondary mt-4 w-full justify-center px-5 py-3 rounded-xl font-semibold disabled:opacity-60"
                    >
                      {busy === 'free' ? 'Activating…' : 'Activate free plan'}
                    </button>
                  </div>
                )}

                <div className="mt-4 grid sm:grid-cols-2 gap-4">
                  {paidPlans.map((plan) => {
                    const isCurrent = currentSub?.plan_id === plan.id;
                    const label = actionLabelFor(plan);
                    const features = Array.isArray(plan.features)
                      ? (plan.features as unknown[]).map((f) => String(f))
                      : [];

                    return (
                      <div
                        key={plan.id}
                        className={`rounded-2xl border p-5 ${
                          isCurrent
                            ? 'border-[var(--sunset)]/40 bg-[var(--sunset)]/[0.04]'
                            : 'border-[var(--border)] bg-white/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-bold text-lg truncate">{plan.name}</p>
                            <p className="text-sm font-semibold text-[var(--sunset)] mt-1">
                              {fmtMoney(plan.price)}
                              <span className="text-[var(--text-muted)] font-normal">/mo</span>
                            </p>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">
                              × {plan.duration_months} month{plan.duration_months === 1 ? '' : 's'}
                            </p>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5">
                              {plan.max_pupils ? `Up to ${plan.max_pupils} pupils` : 'Unlimited pupils'}
                            </p>
                          </div>

                          {isCurrent ? (
                            <span className="shrink-0 px-3 py-1 rounded-md bg-[var(--sunset)]/10 text-xs font-bold text-[var(--sunset)]">
                              Current
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openPlanConfirm(plan, showActive ? 'switch' : 'renew')}
                              disabled={cardBusy}
                              className="shrink-0 px-3 py-1.5 rounded-md bg-[var(--sunset)] text-xs font-semibold text-white disabled:opacity-60"
                            >
                              {busy === `checkout:${plan.id}` ? 'Please wait…' : label}
                            </button>
                          )}
                        </div>

                        {features.length > 0 && (
                          <div className="mt-3 border-t border-[var(--border)] pt-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)] mb-1.5">
                              Features
                            </p>
                            <ul className="space-y-1">
                              {features.map((f, i) => (
                                <li key={i} className="text-xs text-[var(--text-secondary)] flex items-start gap-1.5">
                                  <span className="text-green-600 leading-4">✓</span>
                                  <span>{f}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {paidPlans.length === 0 && (
                  <p className="mt-4 text-sm text-[var(--text-secondary)]">No paid plans are available right now.</p>
                )}
              </div>

              {/* Payment history */}
              <div className="glass rounded-[24px] p-6">
                <h2 className="text-lg font-bold mb-4">Payment history</h2>
                {payments.length === 0 ? (
                  <p className="text-sm text-[var(--text-secondary)]">No payments yet.</p>
                ) : (
                  <div className="space-y-3">
                    {payments.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setSelectedPayment(p);
                          setVerifyState('idle');
                          setVerifyMsg(null);
                        }}
                        className="w-full text-left rounded-xl border border-[var(--border)] bg-white/60 px-4 py-3 hover:bg-white transition"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-sm">{p.description || 'Subscription payment'}</p>
                          <p className="font-semibold text-sm">{fmtMoney(p.amount)}</p>
                        </div>
                        <div className="flex items-center justify-between gap-3 mt-1">
                          <p className="text-xs text-[var(--text-muted)]">
                            {fmtDate(p.payment_date || p.created_at)}
                            {p.payment_method ? ` · ${p.payment_method}` : ''}
                          </p>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              p.status === 'succeeded' || p.status === 'paid' || p.status === 'active'
                                ? 'bg-green-100 text-green-700'
                                : p.status === 'pending'
                                  ? 'bg-amber-100 text-amber-700'
                                  : 'bg-red-100 text-red-700'
                            }`}
                          >
                            {p.status || 'unknown'}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Subscription history */}
              <div className="glass rounded-[24px] p-6">
                <h2 className="text-lg font-bold mb-4">Subscription history</h2>
                {subs.length === 0 ? (
                  <p className="text-sm text-[var(--text-secondary)]">No subscription records yet.</p>
                ) : (
                  <div className="space-y-3">
                    {subs.map((s) => (
                      <div key={s.id} className="rounded-xl border border-[var(--border)] bg-white/60 px-4 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-sm">
                            {s.plan_type || 'Plan'}
                            {s.queued ? ' · scheduled' : ''}
                          </p>
                          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                            {s.status || 'unknown'}
                          </p>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-1">
                          {fmtDate(s.start_date)} to {fmtDate(s.end_date)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Side column: summary / help */}
            <section className="space-y-6">
              <div className="glass rounded-[24px] p-6">
                <h2 className="text-lg font-bold mb-3">How billing works</h2>
                <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
                  <li className="flex gap-2">
                    <span className="text-[var(--sunset)] font-bold">•</span>
                    <span><span className="font-semibold text-[var(--text-primary)]">Upgrades</span> take effect immediately. Stripe charges the pro-rated difference for the rest of your current period, then the new plan&apos;s full price at renewal.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-[var(--sunset)] font-bold">•</span>
                    <span><span className="font-semibold text-[var(--text-primary)]">Downgrades</span> are scheduled. No payment is taken now — your current plan continues until your period ends, then the cheaper plan starts at its normal price.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-[var(--sunset)] font-bold">•</span>
                    <span>When a paid period ends you get a <span className="font-semibold text-[var(--text-primary)]">3-day grace window</span> to pay to continue. If you do not pay within 3 days, access is blocked.</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="text-[var(--sunset)] font-bold">•</span>
                    <span>Your plan only activates after <span className="font-semibold text-[var(--text-primary)]">Stripe confirms payment</span>. A redirect back to this site never activates a plan on its own.</span>
                  </li>
                </ul>
              </div>

              <div className="glass rounded-[24px] p-6">
                <h2 className="text-lg font-bold mb-2">Need to verify a payment?</h2>
                <p className="text-sm text-[var(--text-secondary)] mb-4">
                  If you completed checkout but this page still shows pending, ask the server to check Stripe again.
                </p>
                <button
                  type="button"
                  onClick={verifyPayment}
                  disabled={verifyState === 'checking' || cardBusy}
                  className="btn-secondary w-full justify-center px-5 py-3 rounded-xl font-semibold disabled:opacity-60"
                >
                  {verifyState === 'checking' ? 'Checking payment…' : 'Check payment status'}
                </button>
                {verifyMsg && (
                  <p className={`mt-3 text-sm ${verifyState === 'ok' ? 'text-green-700' : verifyState === 'failed' ? 'text-red-700' : 'text-[var(--text-secondary)]'}`}>
                    {verifyMsg}
                  </p>
                )}
              </div>
            </section>
          </div>
        )}

        {/* Plan confirmation modal — mirrors the app's checkout summary */}
        {confirmState?.kind === 'plan' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => {
              if (!cardBusy) setConfirmState(null);
            }}
          >
            <div
              className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {confirmState.reactivates
                      ? 'Reactivate plan'
                      : confirmState.free
                        ? 'Activate free plan'
                        : confirmState.isDowngrade
                          ? 'Downgrade plan'
                          : confirmState.isUpgrade
                            ? 'Upgrade plan'
                            : confirmState.mode === 'renew-now'
                              ? 'Renew now'
                              : 'Confirm plan'}
                  </p>
                  <h3 className="text-xl font-bold mt-1">{confirmState.plan.name}</h3>
                  <p className="text-sm text-[var(--text-secondary)] mt-1">
                    {confirmState.free ? 'Free' : `${fmtMoney(confirmState.plan.price)}/mo`} · {confirmState.plan.duration_months} month
                    {confirmState.plan.duration_months === 1 ? '' : 's'}
                    {confirmState.plan.max_pupils
                      ? ` · up to ${confirmState.plan.max_pupils} pupils`
                      : ' · unlimited pupils'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmState(null)}
                  disabled={cardBusy}
                  className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-60"
                >
                  Close
                </button>
              </div>

              {confirmState.free && (
                <div className="mt-4 rounded-2xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
                  The free plan can only be activated once per account. Activating it now starts your free period immediately.
                </div>
              )}

              {confirmState.reactivates && (
                <div className="mt-4 rounded-2xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
                  Your cancelled plan still has time remaining, so reactivating the same plan takes effect immediately with{' '}
                  <span className="font-semibold">no payment</span>.
                </div>
              )}

              {!confirmState.free && !confirmState.reactivates && (
                <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[var(--text-secondary)]">Subtotal</span>
                    <span className="font-semibold">{fmtMoney(confirmState.plan.price)}</span>
                  </div>
                  {confirmState.credit > 0 && (
                    <div className="flex items-center justify-between text-sm mt-2">
                      <span className="text-[var(--text-secondary)]">Switch credit (remaining period)</span>
                      <span className="font-semibold text-green-700">-{fmtMoney(confirmState.credit)}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-sm mt-3 border-t border-[var(--border)] pt-3">
                    <span className="font-semibold">
                      {confirmState.isDowngrade ? 'Due now' : 'Total due'}
                    </span>
                    <span className="font-bold text-lg">
                      {confirmState.isDowngrade || confirmState.due < 0.5 ? '£0.00' : fmtMoney(confirmState.due)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] mt-2">VAT included where applicable.</p>
                </div>
              )}

              {confirmState.mode === 'renew-now' && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  <p className="font-semibold">Renewing before your period ends</p>
                  <p className="mt-1">
                    This starts a new paid period immediately and charges the full price now. Any remaining time on your current
                    period may be replaced. If you only want to keep access, you do not need to renew until your period is in its grace window.
                  </p>
                </div>
              )}

              {confirmState.isDowngrade && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  Switching to a cheaper plan: no payment now. Your current plan continues until your period ends, then the
                  new plan takes effect and is charged its normal {fmtMoney(confirmState.plan.price)}/mo at your next renewal.
                </div>
              )}

              {confirmState.isUpgrade && (
                <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                  You are upgrading mid-term. Stripe charges the pro-rated amount for the remainder of your current period.
                  From your next renewal you will be charged the full {fmtMoney(confirmState.plan.price)}/mo.
                </div>
              )}

              {!confirmState.free && !confirmState.reactivates && !confirmState.isDowngrade && !confirmState.isUpgrade && confirmState.mode !== 'renew-now' && (
                <div className="mt-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--text-secondary)]">
                  You will be taken to Stripe&apos;s secure checkout to pay. Your plan activates only after Stripe confirms
                  the payment.
                </div>
              )}

              <div className="mt-5 flex flex-wrap gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmState(null)}
                  disabled={cardBusy}
                  className="btn-ghost px-4 py-2.5 text-sm disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => runPlanConfirm(confirmState)}
                  disabled={cardBusy}
                  className="btn-primary px-5 py-2.5 text-sm disabled:opacity-60"
                >
                  {busy === 'free'
                    ? 'Activating…'
                    : busy === `checkout:${confirmState.plan.id}`
                      ? 'Please wait…'
                      : confirmState.free
                        ? 'Activate free plan'
                        : confirmState.reactivates
                          ? 'Reactivate plan'
                          : confirmState.isDowngrade || confirmState.due < 0.5
                            ? 'Confirm plan change'
                            : 'Continue to secure checkout'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel confirmation modal — mirrors the app's Cancel Subscription dialog */}
        {confirmState?.kind === 'cancel' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => {
              if (!cardBusy) setConfirmState(null);
            }}
          >
            <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold">Cancel Subscription</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                Your {confirmState.planName} subscription stays active until{' '}
                <span className="font-semibold text-[var(--text-primary)]">{fmtDate(confirmState.endDate)}</span>, then access
                ends. You can renew at any time before or after it ends.
              </p>
              <div className="mt-5 flex flex-wrap gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmState(null)}
                  disabled={cardBusy}
                  className="btn-ghost px-4 py-2.5 text-sm disabled:opacity-60"
                >
                  Keep Plan
                </button>
                <button
                  type="button"
                  onClick={() => cancelSubscription(confirmState.subId)}
                  disabled={cardBusy}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--warning,#d97706)] disabled:opacity-60"
                >
                  {busy === 'cancel' ? 'Cancelling…' : 'Cancel Anyway'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Cancel scheduled change confirmation */}
        {confirmState?.kind === 'cancel-queued' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => {
              if (!cardBusy) setConfirmState(null);
            }}
          >
            <div className="w-full max-w-md rounded-[24px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <h3 className="text-xl font-bold">Cancel scheduled change</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-2">
                Remove the scheduled switch to {confirmState.planName}? Your current plan will continue unchanged. No payment is
                involved.
              </p>
              <div className="mt-5 flex flex-wrap gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmState(null)}
                  disabled={cardBusy}
                  className="btn-ghost px-4 py-2.5 text-sm disabled:opacity-60"
                >
                  Keep scheduled change
                </button>
                <button
                  type="button"
                  onClick={cancelQueuedPlan}
                  disabled={cardBusy}
                  className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-[var(--warning,#d97706)] disabled:opacity-60"
                >
                  {busy === 'cancel-queued' ? 'Cancelling…' : 'Cancel scheduled change'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Payment details modal */}
        {selectedPayment && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => {
              if (verifyState !== 'checking') {
                setSelectedPayment(null);
                setVerifyState('idle');
                setVerifyMsg(null);
              }
            }}
          >
            <div className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">Payment details</p>
                  <h3 className="text-xl font-bold mt-1">{selectedPayment.description || 'Subscription payment'}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (verifyState !== 'checking') {
                      setSelectedPayment(null);
                      setVerifyState('idle');
                      setVerifyMsg(null);
                    }
                  }}
                  className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                >
                  Close
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-[var(--bg)] p-3">
                  <p className="text-[var(--text-muted)] text-xs">Amount</p>
                  <p className="font-semibold mt-1">{fmtMoney(selectedPayment.amount)}</p>
                </div>
                <div className="rounded-xl bg-[var(--bg)] p-3">
                  <p className="text-[var(--text-muted)] text-xs">Status</p>
                  <p className="font-semibold mt-1 capitalize">{selectedPayment.status || 'unknown'}</p>
                </div>
                <div className="rounded-xl bg-[var(--bg)] p-3">
                  <p className="text-[var(--text-muted)] text-xs">Date</p>
                  <p className="font-semibold mt-1">{fmtDate(selectedPayment.payment_date || selectedPayment.created_at)}</p>
                </div>
                <div className="rounded-xl bg-[var(--bg)] p-3">
                  <p className="text-[var(--text-muted)] text-xs">Method</p>
                  <p className="font-semibold mt-1">{selectedPayment.payment_method || '—'}</p>
                </div>
              </div>
              {selectedPayment.txn_id && (
                <p className="mt-3 text-xs text-[var(--text-muted)] break-all">Reference: {selectedPayment.txn_id}</p>
              )}

              <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-center gap-3">
                  {verifyState === 'checking' && (
                    <div className="h-5 w-5 rounded-full border-2 border-[var(--sunset)] border-t-transparent animate-spin" />
                  )}
                  {verifyState === 'ok' && <div className="h-5 w-5 rounded-full bg-green-500" />}
                  {verifyState === 'failed' && <div className="h-5 w-5 rounded-full bg-red-500" />}
                  {verifyState === 'idle' && <div className="h-5 w-5 rounded-full bg-amber-400" />}
                  <div>
                    <p className="font-semibold text-sm">
                      {verifyState === 'checking'
                        ? 'Verifying payment...'
                        : verifyState === 'ok'
                          ? 'Payment confirmed'
                          : verifyState === 'failed'
                            ? 'Payment not confirmed'
                            : 'Payment verification'}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {verifyMsg || 'Check the latest status from Stripe and your subscription record.'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-3 justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPayment(null);
                    setVerifyState('idle');
                    setVerifyMsg(null);
                  }}
                  disabled={verifyState === 'checking'}
                  className="btn-ghost px-4 py-2.5 text-sm disabled:opacity-60"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={verifyPayment}
                  disabled={verifyState === 'checking'}
                  className="btn-primary px-5 py-2.5 text-sm disabled:opacity-60"
                >
                  {verifyState === 'checking' ? 'Checking...' : 'Check payment status'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
