import { useState } from 'react';
import { Wallet as WalletIcon, ArrowDownCircle, ArrowUpCircle, Wrench, SlidersHorizontal, ShieldCheck } from 'lucide-react';
import { Card, PageHeader, EmptyState, StatCard, DemoBadge } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { inr, dateLabel } from '@/lib/format';
import { useToast } from '@/components/Toast';
import { Label } from '@/components/auth';

const TYPE_META: Record<string, { icon: typeof WalletIcon; classes: string; sign: string }> = {
  contribution: { icon: ArrowUpCircle, classes: 'bg-amber-50 text-amber-700', sign: '−' },
  benefit: { icon: ArrowDownCircle, classes: 'bg-emerald-50 text-emerald-700', sign: '+' },
  maintenance: { icon: Wrench, classes: 'bg-stone-100 text-stone-600', sign: '−' },
  adjustment: { icon: SlidersHorizontal, classes: 'bg-blue-50 text-blue-700', sign: '±' },
};

export function Wallet() {
  const { state, user } = useStore();
  const { apartment } = useApartmentData();

  if (!user || !apartment) return null;

  const txns = state.transactions.filter((t) => t.userId === user.id).sort((a, b) => b.date.localeCompare(a.date));
  const contributions = txns.filter((t) => t.type === 'contribution').reduce((s, t) => s + Math.abs(t.amount), 0);
  const benefits = txns.filter((t) => t.type === 'benefit').reduce((s, t) => s + t.amount, 0);
  const maintenance = txns.filter((t) => t.type === 'maintenance').reduce((s, t) => s + Math.abs(t.amount), 0);
  const balance = txns.reduce((s, t) => s + t.amount, 0);

  return (
    <div>
      <PageHeader
        title="Savings wallet"
        subtitle={`Your solar savings record with ${apartment.name}.`}
        action={<DemoBadge>Financial record only — not a payment wallet</DemoBadge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<WalletIcon className="h-5 w-5" />} label="Net record balance" value={inr(balance)} sub="Benefits minus contributions and charges" />
        <StatCard icon={<ArrowUpCircle className="h-5 w-5" />} label="Total contributed" value={inr(contributions, true)} sub="Towards the solar fund" />
        <StatCard icon={<ArrowDownCircle className="h-5 w-5" />} label="Benefits credited" value={inr(benefits, true)} sub="From monthly allocations" />
        <StatCard icon={<Wrench className="h-5 w-5" />} label="Maintenance adjustments" value={inr(maintenance, true)} sub="Cleaning, servicing etc." />
      </div>

      <Card className="mt-6 p-6">
        <h2 className="text-lg font-semibold text-stone-900">Transaction history</h2>
        {txns.length === 0 ? (
          <div className="mt-4">
            <EmptyState icon={<WalletIcon className="h-8 w-8" />} title="No transactions yet" body="Your contributions and credited benefits will appear here once allocations are run." />
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-stone-100">
            {txns.map((t) => {
              const meta = TYPE_META[t.type] ?? TYPE_META.adjustment;
              const Icon = meta.icon;
              return (
                <li key={t.id} className="flex items-center gap-3 py-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${meta.classes}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-900">{t.description}</p>
                    <p className="text-xs capitalize text-stone-500">{t.type} · {dateLabel(t.date)}</p>
                  </div>
                  <p className={`text-sm font-bold ${t.amount >= 0 ? 'text-emerald-700' : 'text-stone-700'}`}>
                    {t.amount >= 0 ? '+' : '−'}{inr(Math.abs(t.amount))}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card className="mt-6 p-5">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <p className="text-sm text-stone-600">
            <strong className="text-stone-900">Privacy:</strong> your wallet is visible only to you and your apartment admin.
            This dashboard is a transparent financial record of how solar benefits are shared — it is not a real payment wallet
            and no money is transferred through SolarShare.
          </p>
        </div>
      </Card>
    </div>
  );
}

export function AdminWallets() {
  const { state, updateState } = useStore();
  const { apartment, members } = useApartmentData();
  const toast = useToast();
  const [selected, setSelected] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [desc, setDesc] = useState('');

  if (!apartment) return null;
  const residents = members.filter((m) => m.role === 'resident');
  const active = residents.find((r) => r.id === selected) ?? null;

  const txnsFor = (uid: string) => state.transactions.filter((t) => t.userId === uid).sort((a, b) => b.date.localeCompare(a.date));
  const balanceFor = (uid: string) => txnsFor(uid).reduce((s, t) => s + t.amount, 0);

  const addAdjustment = () => {
    if (!active) return;
    const amt = Number(amount);
    if (!Number.isFinite(amt) || amt === 0) { toast('Enter a non-zero amount (negative for a charge).', 'error'); return; }
    if (!desc.trim()) { toast('Enter a short description.', 'error'); return; }
    updateState((s) => ({
      ...s,
      transactions: [
        ...s.transactions,
        { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, userId: active.id, date: new Date().toISOString(), type: 'adjustment', description: desc.trim(), amount: Math.round(amt) },
      ],
    }));
    toast(`Adjustment recorded for ${active.name}.`);
    setAmount('');
    setDesc('');
  };

  return (
    <div>
      <PageHeader title="Resident wallets" subtitle={`Financial records for all residents of ${apartment.name}.`} action={<DemoBadge>Records only</DemoBadge>} />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-5 lg:col-span-2">
          <h2 className="mb-3 text-lg font-semibold text-stone-900">Residents</h2>
          <ul className="max-h-[28rem] space-y-1 overflow-y-auto">
            {residents.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => setSelected(r.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-3 text-left transition ${selected === r.id ? 'bg-emerald-50 ring-1 ring-inset ring-emerald-300' : 'hover:bg-stone-50'}`}
                >
                  <span>
                    <span className="block text-sm font-semibold text-stone-900">{r.name}</span>
                    <span className="text-xs text-stone-500">Flat {r.flatNumber}</span>
                  </span>
                  <span className={`text-sm font-bold ${balanceFor(r.id) >= 0 ? 'text-emerald-700' : 'text-stone-700'}`}>{inr(balanceFor(r.id), true)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <div className="lg:col-span-3">
          {!active ? (
            <Card className="p-6">
              <EmptyState icon={<WalletIcon className="h-8 w-8" />} title="Select a resident" body="Choose a resident on the left to view their full transaction history and record adjustments." />
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard icon={<WalletIcon className="h-5 w-5" />} label={`${active.name}'s balance`} value={inr(balanceFor(active.id))} sub={`Flat ${active.flatNumber}`} />
                <StatCard icon={<ArrowDownCircle className="h-5 w-5" />} label="Benefits credited" value={inr(txnsFor(active.id).filter((t) => t.type === 'benefit').reduce((s, t) => s + t.amount, 0), true)} sub="Lifetime" />
              </div>

              <Card className="mt-4 p-6">
                <h2 className="text-lg font-semibold text-stone-900">Transaction history — {active.name}</h2>
                <ul className="mt-3 divide-y divide-stone-100">
                  {txnsFor(active.id).map((t) => {
                    const meta = TYPE_META[t.type] ?? TYPE_META.adjustment;
                    const Icon = meta.icon;
                    return (
                      <li key={t.id} className="flex items-center gap-3 py-2.5">
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.classes}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-stone-900">{t.description}</p>
                          <p className="text-xs capitalize text-stone-500">{t.type} · {dateLabel(t.date)}</p>
                        </div>
                        <p className={`text-sm font-bold ${t.amount >= 0 ? 'text-emerald-700' : 'text-stone-700'}`}>{t.amount >= 0 ? '+' : '−'}{inr(Math.abs(t.amount))}</p>
                      </li>
                    );
                  })}
                </ul>
              </Card>

              <Card className="mt-4 p-6">
                <h2 className="text-lg font-semibold text-stone-900">Record a maintenance adjustment</h2>
                <p className="mt-1 text-sm text-stone-500">Use a negative amount for charges deducted from the resident's record.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div>
                    <Label htmlFor="adj-amt">Amount (₹)</Label>
                    <input id="adj-amt" type="number" className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" placeholder="e.g. -350" value={amount} onChange={(e) => setAmount(e.target.value)} />
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="adj-desc">Description</Label>
                    <input id="adj-desc" className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" placeholder="e.g. Inverter servicing share — March" value={desc} onChange={(e) => setDesc(e.target.value)} />
                  </div>
                </div>
                <button onClick={addAdjustment} className="mt-4 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
                  Record adjustment
                </button>
              </Card>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
