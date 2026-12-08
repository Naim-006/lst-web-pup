'use client';

import { FormEvent, Suspense, useEffect, useMemo, useState } from 'react';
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

const GRACE_MS = 3 * 24 * 60 * 60 * 1000;
const PENDING_WINDOW_MS = 15 * 60 * 1000;

function fmtDate(v?: string | null) {
  if (!v) return '—';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function fmtMoney(v?: number | null) {
  if (v == null || Number.isNaN(Number(v))) return '—';
  return `£${Number(v).toFixed(2)}`;
}
function isFreePlan(plan: Plan) {
  return plan.is_free_tier || Number(plan.price) === 0 || plan.name.toLowerCase().includes('free');
}

function getDisplayStatus(subs: SubRow[]) {
  const now = Date.now();
  const rows = [...subs].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
  const meaningful = rows.filter((s) => ['active', 'cancelled', 'pending', 'rejected', 'revoked'].includes(String(s.status || '')));
  const activeCovering = rows.find((s) => {
    if (s.status !== 'active') return false;
    const start = s.start_date ? new Date(s.start_date).getTime() : NaN;
    const end = s.end_date ? new Date(s.end_date).getTime() : NaN;
    return !Number.isNaN(start) && !Number.isNaN(end) && start <= now && end >= now;
  });
  if (activeCovering) return { label: 'Active', tone: 'green' as const, sub: activeCovering, message: 'Your subscription is active.' };
  const graceActive = rows.find((s) => {
    if (s.status !== 'active') return false;
    const end = s.end_date ? new Date(s.end_date).getTime() : NaN;
    return !Number.isNaN(end) && end < now && end > now - GRACE_MS;
  });
  if (graceActive) return { label: 'Grace period', tone: 'amber' as const, sub: graceActive, message: 'Your paid period ended. You have a 3-day grace window to continue.' };
  const cancelledValid = rows.find((s) => {
    if (s.status !== 'cancelled') return false;
    const end = s.end_date ? new Date(s.end_date).getTime() : NaN;
    return !Number.isNaN(end) && end > now;
  });
  if (cancelledValid) return { label: 'Cancelled (valid until end date)', tone: 'amber' as const, sub: cancelledValid, message: 'Subscription is cancelled but still valid until the end date.' };
  const pending = rows.find((s) => {
    if (s.status !== 'pending' || s.queued) return false;
    const ps = String(s.payment_status || '');
    if (['failed', 'expired', 'cancelled', 'cancelled_by_user', 'queued_downgrade'].includes(ps)) return false;
    const created = s.created_at ? new Date(s.created_at).getTime() : NaN;
    return !Number.isNaN(created) && created > now - PENDING_WINDOW_MS;
  });
  if (pending) return { label: 'Pending confirmation', tone: 'amber' as const, sub: pending, message: 'Payment/confirmation is pending. If you completed checkout, refresh in a moment.' };
  const latest = meaningful[0];
  if (latest?.status === 'revoked') return { label: 'Blocked (revoked)', tone: 'red' as const, sub: latest, message: 'This subscription was blocked. Contact support/admin or choose a new plan.' };
  if (latest?.status === 'rejected') return { label: 'Payment not confirmed', tone: 'red' as const, sub: latest, message: 'The last payment attempt was not confirmed. You can try again.' };
  if (latest?.status === 'active' && latest.end_date && new Date(latest.end_date).getTime() <= now - GRACE_MS) {
    return { label: 'Expired', tone: 'red' as const, sub: latest, message: 'Your subscription ended and the grace window has passed.' };
  }
  if (latest?.status === 'cancelled' && latest.payment_status === 'expired') {
    return { label: 'Cancelled (grace expired)', tone: 'red' as const, sub: latest, message: 'The grace window passed without payment. Please subscribe again.' };
  }
  if (latest) return { label: 'No active subscription', tone: 'red' as const, sub: latest, message: 'No active subscription was found. Choose a plan to continue.' };
  return { label: 'No subscription selected', tone: 'blue' as const, sub: null, message: 'Choose a plan to get started. If your free trial is still available, the system will apply the normal rules.' };
}

export default function InstructorSubscriptionPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[var(--bg)] flex items-center justify-center text-[var(--text-secondary)]">Loading subscription settings…</main>}>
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
  const [verifyState, setVerifyState] = useState<'idle'|'checking'|'ok'|'failed'>('idle');
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);

  async function loadAll(userId: string) {
    const [{ data: planData, error: planErr }, { data: subData, error: subErr }, { data: payData, error: payErr }, { data: profileData, error: profileErr }] = await Promise.all([
      supabase.from('subscription_plans').select('id,name,price,duration_months,max_pupils,is_free_tier,is_active,features,sort_order').eq('is_active', true).order('sort_order', { ascending: true }).order('price', { ascending: true }),
      supabase.from('instructor_subscriptions').select('id,plan_id,plan_type,amount,start_date,end_date,status,payment_status,queued,created_at').eq('instructor_id', userId).order('created_at', { ascending: false }).limit(20),
      supabase.from('instructor_payments').select('id,amount,status,payment_method,payment_date,description,txn_id,created_at').eq('instructor_id', userId).order('created_at', { ascending: false }).limit(20),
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
    setPlans((planData as Plan[] ?? []).filter((x) => x.is_active));
    setSubs((subData as SubRow[] ?? []));
    setPayments((payData as PaymentRow[] ?? []));
    setView({ kind: 'ready' });
  }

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
        if (!user) { setView({ kind: 'signed_out' }); return; }
        await loadAll(user.id);
      } catch (e: any) {
        if (!mounted) return;
        setView({ kind: 'error', message: e?.message || 'Could not load subscription settings.' });
      }
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setProfile(null); setPlans([]); setSubs([]); setPayments([]); setView({ kind: 'signed_out' });
      }
    });
    return () => { mounted = false; sub.subscription.unsubscribe(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function signIn(e: FormEvent) {
    e.preventDefault();
    setBusy('signin'); setError(null); setNotice(null);
    try {
      const { data, error: signInErr } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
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

  function confirm(msg: string): Promise<boolean> {
    return new Promise((resolve) => {
      // Simple inline confirm using browser API
      if (typeof window !== 'undefined') {
        const result = window.confirm(msg);
        resolve(result);
      } else {
        resolve(false);
      }
    });
  }

  async function signOut() {
    setBusy('signout'); setError(null); setNotice(null);
    await supabase.auth.signOut();
    setView({ kind: 'signed_out' });
    setBusy(null);
  }

  async function refresh() {
    if (!profile?.id) return;
    setBusy('refresh'); setError(null);
    try { await loadAll(profile.id); setNotice('Status refreshed.'); }
    catch (e: any) { setError(e?.message || 'Could not refresh.'); }
    finally { setBusy(null); }
  }

  async function cancelSubscription() {
    if (!selectedPayment || selectedPayment.status === 'pending' || !profile?.id) return;
    const ok = await confirm('Are you sure you want to cancel your subscription? Your access will continue until the end of your current paid period, and you can renew at any time.');
    if (!ok) return;
    setBusy('cancelling'); setError(null); setNotice(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('cancel-subscription', {
        body: { subscription_id: selectedPayment.id },
      });
      if (fnErr) throw fnErr;
      await loadAll(profile!.id);
      const d = data as any;
      if (d?.success === true) {
        setNotice('Subscription cancelled. Access continues until the end of your current period.');
      } else {
        setError((d?.error as string) || 'Could not cancel subscription.');
      }
    } catch (e: any) {
      setError(e?.message || 'Could not cancel subscription.');
    } finally { setBusy(null); }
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
      if (fnErr) throw fnErr;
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

  async function toggleAutoPay() {
    if (!profile?.id || !selectedPayment) return;
    // Auto-pay state comes from the subscription row, not the payment row.
    // We determine the current state by checking if there's an active subscription
    // with auto_pay=true. For now, we'll just toggle and let the server decide.
    setBusy('autopay');
    setVerifyState('checking');
    setVerifyMsg('Updating auto-pay settings...');
    try {
      // Always try to enable auto-pay; the server will reject if conditions aren't met.
      const { data, error: fnErr } = await supabase.functions.invoke('enable-auto-pay', {
        body: { subscription_id: selectedPayment.id },
      });
      if (fnErr) throw fnErr;
      await loadAll(profile.id);
      const d = data as any;
      if (d?.enabled === true) {
        setVerifyState('ok');
        setVerifyMsg('Auto-pay turned on.');
      } else if (d?.already_on === true) {
        setVerifyState('ok');
        setVerifyMsg('Auto-pay was already on.');
      } else if (d?.disabled === true) {
        setVerifyState('ok');
        setVerifyMsg('Auto-pay turned off.');
      } else {
        setVerifyState('failed');
        setVerifyMsg(d?.error || 'Could not update auto-pay.');
      }
    } catch (e: any) {
      setVerifyState('failed');
      setVerifyMsg(e?.message || 'Could not update auto-pay.');
    } finally { setBusy(null); }
  }

  async function activateFreeTrial() {
    setBusy('free'); setError(null); setNotice(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('activate-free-trial');
      if (fnErr) throw fnErr;
      if (data?.success === true) {
        setNotice('Free plan activated. You can return to the app and refresh status.');
        if (profile?.id) await loadAll(profile.id);
      } else {
        setError((data?.error as string) || 'Could not activate free plan.');
      }
    } catch (e: any) {
      setError(e?.message || 'Could not activate free plan.');
    } finally { setBusy(null); }
  }

  async function startCheckout(planId: string) {
    setBusy(`checkout:${planId}`); setError(null); setNotice(null);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke('create-checkout-session', {
        body: { plan_id: planId, cancel_path: '/instructor/subscription?checkout=cancelled' },
      });
      if (fnErr) throw fnErr;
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
      const url = data?.url as string | undefined;
      if (!url) throw new Error((data?.error as string) || 'Checkout link was not returned.');
      window.location.href = url;
    } catch (e: any) {
      setError(e?.message || 'Could not start checkout.');
    } finally { setBusy(null); }
  }

  const status = getDisplayStatus(subs);
  const freeTierUsed = subs.some((s) => {
    const plan = plans.find((p) => p.id === s.plan_id);
    if (plan?.is_free_tier) return true;
    const t = String(s.plan_type || '').toLowerCase();
    return t === 'free trial' || t === 'free';
  });

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--text-primary)]">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 py-8 sm:py-12">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--sunset)] mb-2">Lesson Tracker Pro</p>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Instructor subscription</h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] mt-2">Manage your instructor subscription using the same account you use in the app.</p>
          </div>
          <Link href="/instructor" className="btn-secondary px-4 py-2.5 text-sm hidden sm:inline-flex">Back</Link>
        </div>

        {notice && <div className="mb-4 rounded-2xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">{notice}</div>}
        {error && <div className="mb-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

        {view.kind === 'loading' && <div className="glass rounded-[24px] p-8 text-center text-[var(--text-secondary)]">Loading subscription settings…</div>}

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
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border)] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--sunset)]/20" autoComplete="email" />
              </label>
              <label className="block">
                <span className="text-sm font-medium">Password</span>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border border-[var(--border)] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[var(--sunset)]/20" autoComplete="current-password" />
              </label>
              <button type="submit" disabled={busy === 'signin'} className="btn-primary w-full justify-center px-6 py-3 disabled:opacity-60">{busy === 'signin' ? 'Signing in…' : 'Sign in'}</button>
            </form>
          </div>
        )}

        {view.kind === 'forbidden' && (
          <div className="max-w-lg glass rounded-[24px] p-6 sm:p-8">
            <h2 className="text-xl font-bold mb-2">Instructor account required</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6">This page is only for instructor subscriptions. {view.email ? `Signed in as ${view.email}.` : ''}</p>
            <button onClick={signOut} className="btn-secondary px-5 py-3">Sign out</button>
          </div>
        )}

        {view.kind === 'ready' && profile && (
          <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-6">
            <section className="space-y-6">
              <div className="glass rounded-[24px] p-6">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-sm text-[var(--text-secondary)]">Signed in as</p>
                    <p className="font-semibold">{profile.full_name || profile.email || 'Instructor'}</p>
                    <p className="text-sm text-[var(--text-secondary)]">{profile.email}</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={refresh} disabled={busy === 'refresh'} className="btn-secondary px-4 py-2.5 text-sm disabled:opacity-60">{busy === 'refresh' ? 'Refreshing…' : 'Refresh'}</button>
                    <button onClick={signOut} disabled={busy === 'signout'} className="btn-ghost px-4 py-2.5 text-sm disabled:opacity-60">Sign out</button>
                  </div>
                </div>
                <div className={`mt-5 rounded-2xl border px-4 py-4 ${status.tone === 'green' ? 'bg-green-50 border-green-200 text-green-800' : status.tone === 'amber' ? 'bg-amber-50 border-amber-200 text-amber-800' : status.tone === 'red' ? 'bg-red-50 border-red-200 text-red-700' : 'bg-blue-50 border-blue-200 text-blue-800'}`}>
                  <p className="font-semibold">{status.label}</p>
                  <p className="text-sm mt-1 opacity-90">{status.message}</p>
                  {status.sub?.end_date && <p className="text-sm mt-2">Period end: <span className="font-medium">{fmtDate(status.sub.end_date)}</span></p>}
                  {status.sub?.plan_type && <p className="text-sm mt-1">Plan: <span className="font-medium">{status.sub.plan_type}</span></p>}
                  {(status.tone === 'red' || status.label.toLowerCase().includes('grace') || status.label.toLowerCase().includes('cancelled') || status.label.toLowerCase().includes('pending')) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a href="#plans" className="inline-flex items-center rounded-xl bg-[var(--sunset)] px-4 py-2 text-sm font-semibold text-white hover:opacity-95">Renew / choose plan</a>
                      <button type="button" onClick={() => { setSelectedPayment({ id: 'status-check', amount: status.sub?.amount ?? null, status: status.sub?.status ?? null, payment_method: null, payment_date: status.sub?.created_at ?? null, description: 'Subscription status check', txn_id: null, created_at: status.sub?.created_at ?? null }); setVerifyState('idle'); setVerifyMsg(null); }} className="inline-flex items-center rounded-xl border border-current/20 px-4 py-2 text-sm font-semibold hover:bg-black/5">Check payment status</button>
                    </div>
                  )}
                  {(status.tone === 'green' || status.tone === 'amber') && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {status.sub?.status === 'active' && (
                        <button type="button" onClick={() => { setSelectedPayment({ id: 'autopay-toggle', amount: status.sub?.amount ?? null, status: status.sub?.status ?? null, payment_method: null, payment_date: status.sub?.created_at ?? null, description: 'Toggle auto-pay', txn_id: null, created_at: status.sub?.created_at ?? null }); setVerifyState('idle'); setVerifyMsg(null); }} className="inline-flex items-center rounded-xl border border-current/20 px-4 py-2 text-sm font-semibold hover:bg-black/5">Toggle auto-pay</button>
                      )}
                    </div>
                  )}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-4">After payment or plan changes, return to the Lesson Tracker app and tap <span className="font-medium">Refresh status</span>.</p>
              </div>

              <div id="plans" className="glass rounded-[24px] p-6">
                <h2 className="text-xl font-bold mb-1">Plans</h2>
                <p className="text-sm text-[var(--text-secondary)] mb-5">Choose the plan that fits your business. Paid plans are completed securely through Stripe.</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  {plans.map((plan) => {
                    const free = isFreePlan(plan);
                    const usedFree = free && freeTierUsed;
                    return (
                      <div key={plan.id} className="rounded-xl border border-[var(--border)] bg-white/70 p-4 shadow-sm hover:bg-white transition">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-bold text-base">{plan.name}</p>
                            <p className="text-sm text-[var(--text-secondary)]">{plan.duration_months} month{plan.duration_months === 1 ? '' : 's'}{plan.max_pupils ? ` · up to ${plan.max_pupils} pupils` : ' · unlimited pupils'}</p>
                          </div>
                          <p className="text-lg font-bold text-[var(--sunset)]">{free ? 'Free' : fmtMoney(plan.price)}</p>
                        </div>
                        <button
                          onClick={() => free ? activateFreeTrial() : startCheckout(plan.id)}
                          disabled={busy !== null || usedFree}
                          className={`w-full justify-center px-4 py-2.5 rounded-xl font-semibold transition ${free ? 'btn-secondary' : 'btn-primary'} mt-3`}
                        >
                          {usedFree ? 'Free plan already used' : busy === (free ? 'free' : `checkout:${plan.id}`) ? 'Please wait…' : free ? 'Activate free plan' : 'Continue to secure checkout'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <section className="space-y-6">
              <div className="glass rounded-[24px] p-6">
                <h2 className="text-lg font-bold mb-4">Payment history</h2>
                {payments.length === 0 ? <p className="text-sm text-[var(--text-secondary)]">No payments yet.</p> : (
                  <div className="space-y-3">
                    {payments.map((p) => (
                      <button key={p.id} type="button" onClick={() => { setSelectedPayment(p); setVerifyState('idle'); setVerifyMsg(null); }} className="w-full text-left rounded-xl border border-[var(--border)] bg-white/60 px-4 py-3 hover:bg-white transition">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-sm">{p.description || 'Subscription payment'}</p>
                          <p className="font-semibold text-sm">{fmtMoney(p.amount)}</p>
                        </div>
                        <div className="flex items-center justify-between gap-3 mt-1">
                          <p className="text-xs text-[var(--text-muted)]">{fmtDate(p.payment_date || p.created_at)}{p.payment_method ? ` · ${p.payment_method}` : ''}</p>
                          <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${p.status === 'succeeded' || p.status === 'paid' || p.status === 'active' ? 'bg-green-100 text-green-700' : p.status === 'pending' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>{p.status || 'unknown'}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="glass rounded-[24px] p-6">
                <h2 className="text-lg font-bold mb-4">Subscription history</h2>
                {subs.length === 0 ? <p className="text-sm text-[var(--text-secondary)]">No subscription records yet.</p> : (
                  <div className="space-y-3">
                    {subs.map((s) => (
                      <div key={s.id} className="rounded-xl border border-[var(--border)] bg-white/60 px-4 py-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium text-sm">{s.plan_type || 'Plan'}</p>
                          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">{s.status || 'unknown'}</p>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-1">{fmtDate(s.start_date)} to {fmtDate(s.end_date)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {selectedPayment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={() => { if (verifyState !== 'checking') { setSelectedPayment(null); setVerifyState('idle'); setVerifyMsg(null); } }}>
            <div className="w-full max-w-lg rounded-[24px] bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-muted)]">Payment details</p>
                  <h3 className="text-xl font-bold mt-1">{selectedPayment.description || 'Subscription payment'}</h3>
                </div>
                <button type="button" onClick={() => { if (verifyState !== 'checking') { setSelectedPayment(null); setVerifyState('idle'); setVerifyMsg(null); } }} className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">Close</button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-[var(--bg)] p-3"><p className="text-[var(--text-muted)] text-xs">Amount</p><p className="font-semibold mt-1">{fmtMoney(selectedPayment.amount)}</p></div>
                <div className="rounded-xl bg-[var(--bg)] p-3"><p className="text-[var(--text-muted)] text-xs">Status</p><p className="font-semibold mt-1 capitalize">{selectedPayment.status || 'unknown'}</p></div>
                <div className="rounded-xl bg-[var(--bg)] p-3"><p className="text-[var(--text-muted)] text-xs">Date</p><p className="font-semibold mt-1">{fmtDate(selectedPayment.payment_date || selectedPayment.created_at)}</p></div>
                <div className="rounded-xl bg-[var(--bg)] p-3"><p className="text-[var(--text-muted)] text-xs">Method</p><p className="font-semibold mt-1">{selectedPayment.payment_method || '—'}</p></div>
              </div>
              {selectedPayment.txn_id && <p className="mt-3 text-xs text-[var(--text-muted)] break-all">Reference: {selectedPayment.txn_id}</p>}

              <div className="mt-5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
                <div className="flex items-center gap-3">
                  {verifyState === 'checking' && <div className="h-5 w-5 rounded-full border-2 border-[var(--sunset)] border-t-transparent animate-spin" />}
                  {verifyState === 'ok' && <div className="h-5 w-5 rounded-full bg-green-500" />}
                  {verifyState === 'failed' && <div className="h-5 w-5 rounded-full bg-red-500" />}
                  {verifyState === 'idle' && <div className="h-5 w-5 rounded-full bg-amber-400" />}
                  <div>
                    <p className="font-semibold text-sm">
                      {verifyState === 'checking' ? 'Verifying payment...' : verifyState === 'ok' ? 'Payment confirmed' : verifyState === 'failed' ? 'Payment not confirmed' : 'Payment verification'}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {verifyMsg || 'Check the latest status from Stripe and your subscription record.'}
                    </p>
                  </div>
                </div>
                {selectedPayment && (
                  <div className="mt-3 p-3 rounded-xl bg-[var(--bg)]/50 text-sm">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--text-secondary)]">Auto-pay</span>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${/* auto_pay from subscription, shown after toggle */''}`}>
                        {''}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-3 justify-end">
                <button type="button" onClick={() => { setSelectedPayment(null); setVerifyState('idle'); setVerifyMsg(null); }} disabled={verifyState === 'checking'} className="btn-ghost px-4 py-2.5 text-sm disabled:opacity-60">Close</button>
                <button type="button" onClick={verifyPayment} disabled={verifyState === 'checking'} className="btn-primary px-5 py-2.5 text-sm disabled:opacity-60">
                  {verifyState === 'checking' ? 'Checking...' : 'Check payment status'}
                </button>
                {selectedPayment && selectedPayment.status !== 'pending' && (
                  <button type="button" onClick={() => { setSelectedPayment(null); }} disabled={verifyState === 'checking'} className="btn-ghost px-4 py-2.5 text-sm text-red-600 disabled:opacity-60">
                    Cancel subscription
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
