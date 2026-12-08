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

export default function InstructorSubscriptionPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[var(--bg)] flex items-center justify-center text-[var(--text-secondary)]">Loading subscription settings…</main>}>
      <div>Placeholder</div>
    </Suspense>
  );
}