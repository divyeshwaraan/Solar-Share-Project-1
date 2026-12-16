import { useState } from 'react';
import { PieChart, Equal, Gauge, HandCoins, Blend, Save, Info } from 'lucide-react';
import { Card, PageHeader, DemoBadge, EmptyState } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { inr, num, monthLabel, dateLabel } from '@/lib/format';
import { useToast } from '@/components/Toast';
import type { AllocationMethod, AllocationRun, AllocationShare } from '@/lib/types';
import { Label } from '@/components/auth';

const METHODS: Array<{ key: AllocationMethod; name: string; icon: typeof Equal; body: string }> = [
  { key: 'equal', name: 'Equal split', icon: Equal, body: 'Every participating flat receives the same share, regardless of usage or contribution.' },
  { key: 'consumption', name: 'Consumption-based', icon: Gauge, body: 'Shares are proportional to each flat\'s monthly electricity consumption.' },
  { key: 'contribution', name: 'Contribution-based', icon: HandCoins, body: 'Shares are proportional to what each flat contributed to the installation fund.' },
  { key: 'hybrid', name: 'Hybrid', icon: Blend, body: 'A fixed equal base plus parts weighted by consumption and contribution.' },
];

interface Preview { userId: string; userName: string; flatNumber: string; amount: number }

const computeShares = (method: AllocationMethod, net: number, members: Array<{ id: string; name: string; flatNumber: string; monthlyConsumption: number; contribution: number }>): Preview[] => {
  const totalConsumption = members.reduce((s, m) => s + m.monthlyConsumption, 0) || 1;
  const totalContribution = members.reduce((s, m) => s + m.contribution, 0) || 1;
  return members.map((m) => {
    let amount = 0;
    if (method === 'equal') amount = net / members.length;
    else if (method === 'consumption') amount = net * (m.monthlyConsumption / totalConsumption);
    else if (method === 'contribution') amount = net * (m.contribution / totalContribution);
    else amount = net * (0.5 / members.length + 0.25 * (m.monthlyConsumption / totalConsumption) + 0.25 * (m.contribution / totalContribution));
    return { userId: m.id, userName: m.name, flatNumber: m.flatNumber, amount: Math.round(amount) };
  });
};

export default function Allocation() {
  const { state, user, updateState } = useStore();
  const { apartment, members } = useApartmentData();
  const toast = useToast();

  const isAdmin = user?.role === 'admin';
  const [method, setMethod] = useState<AllocationMethod>('hybrid');
  const [totalSavings, setTotalSavings] = useState('82000');
  const [reservePct, setReservePct] = useState('12');

  if (!apartment) return null;

  const residents = members.filter((m) => m.role === 'resident');
  const contributions = residents.map((m) => ({
    ...m,
    contribution: Math.abs(state.transactions.filter((t) => t.userId === m.id && t.type === 'contribution').reduce((s, t) => s + t.amount, 0)) || 50000,
  }));

  const gross = Number(totalSavings) || 0;
  const reserve = Math.round(gross * ((Number(reservePct) || 0) / 100));
  const net = gross - reserve;
  const preview = gross > 0 && residents.length > 0 ? computeShares(method, net, contributions) : [];

  const pastRuns = state.allocations.filter((a) => a.apartmentId === apartment.id).sort((a, b) => b.month.localeCompare(a.month));
  const myRunShares = (run: AllocationRun) => (isAdmin ? run.shares : run.shares.filter((s) => s.userId === user?.id));

  const runAllocation = () => {
    if (gross <= 0) { toast('Enter the total monthly savings first.', 'error'); return; }
    if (net <= 0) { toast('Maintenance reserve leaves nothing to allocate.', 'error'); return; }
    const month = new Date().toISOString().slice(0, 7);
    if (pastRuns.some((r) => r.month === month)) { toast('An allocation for this month already exists.', 'error'); return; }
    const previews = computeShares(method, net, contributions);
    const totalContribution = contributions.reduce((sum, m) => sum + m.contribution, 0) || 1;
    const totalConsumption = contributions.reduce((sum, m) => sum + m.monthlyConsumption, 0) || 1;
    const shares: AllocationShare[] = previews.map((sh) => {
      const member = contributions.find((m) => m.id === sh.userId);
      const consumptionW = member ? member.monthlyConsumption / totalConsumption : 0;
      const contributionW = member ? member.contribution / totalContribution : 0;
      const weight = method === 'equal' ? 1 / previews.length
        : method === 'consumption' ? consumptionW
        : method === 'contribution' ? contributionW
        : 0.5 / previews.length + 0.25 * consumptionW + 0.25 * contributionW;
      return { ...sh, weight };
    });
    updateState((s) => ({
      ...s,
      allocations: [
        ...s.allocations,
        {
          id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
          apartmentId: apartment.id,
          month,
          method,
          totalSavings: gross,
          maintenanceReserve: reserve,
          createdAt: new Date().toISOString(),
          shares,
        },
      ],
      transactions: [
        ...s.transactions,
        ...shares.map((sh) => ({
          id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}${sh.userId}`,
          userId: sh.userId,
          date: new Date().toISOString(),
          type: 'benefit' as const,
          description: `Solar savings credited (${month}, ${method} method)`,
          amount: sh.amount,
        })),
      ],
    }));
    toast(`Allocation recorded for ${monthLabel(month)} — ${shares.length} resident shares credited to wallets.`);
  };

  return (
    <div>
      <PageHeader
        title="Benefit allocation"
        subtitle="Distribute each month's solar savings among residents by your chosen method."
        action={<DemoBadge>Financial records, not auto transfers</DemoBadge>}
      />

      <div className="grid gap-6 lg:grid-cols-5">
        {isAdmin && (
          <Card className="p-6 lg:col-span-2">
            <h2 className="text-lg font-semibold text-stone-900">Run this month's allocation</h2>
            <div className="mt-4 space-y-3">
              {METHODS.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setMethod(m.key)}
                  className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                    method === m.key ? 'border-emerald-600 bg-emerald-50 ring-1 ring-inset ring-emerald-600' : 'border-stone-200 bg-white hover:border-stone-300'
                  }`}
                >
                  <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${method === m.key ? 'bg-emerald-600 text-white' : 'bg-stone-100 text-stone-600'}`}>
                    <m.icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className={`block text-sm font-semibold ${method === m.key ? 'text-emerald-900' : 'text-stone-900'}`}>{m.name}</span>
                    <span className="mt-0.5 block text-xs text-stone-600">{m.body}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="savings">Total savings (₹)</Label>
                <input id="savings" type="number" min={0} className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" value={totalSavings} onChange={(e) => setTotalSavings(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="reserve">Maintenance reserve (%)</Label>
                <input id="reserve" type="number" min={0} max={90} className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20" value={reservePct} onChange={(e) => setReservePct(e.target.value)} />
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-stone-50 p-4 text-sm">
              <div className="flex justify-between text-stone-600"><span>Gross savings</span><span className="font-semibold text-stone-900">{inr(gross)}</span></div>
              <div className="flex justify-between text-stone-600"><span>Maintenance reserve</span><span className="font-semibold text-stone-900">− {inr(reserve)}</span></div>
              <div className="mt-1 flex justify-between border-t border-stone-200 pt-2 font-semibold text-emerald-700"><span>Pool to allocate</span><span>{inr(net)}</span></div>
              <p className="mt-2 text-xs text-stone-500">Across {residents.length} participating resident(s).</p>
            </div>

            <button onClick={runAllocation} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
              <Save className="h-4 w-4" /> Record allocation for {monthLabel(new Date().toISOString().slice(0, 7))}
            </button>
          </Card>
        )}

        <div className={isAdmin ? 'lg:col-span-3' : 'lg:col-span-5'}>
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900">{isAdmin ? 'Live preview' : 'This month at a glance'}</h2>
              <span className="text-xs text-stone-500">{METHODS.find((m) => m.key === method)?.name}</span>
            </div>
            {preview.length === 0 ? (
              <EmptyState icon={<PieChart className="h-8 w-8" />} title="Nothing to preview yet" body="Enter savings and add residents to see the split." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
                      <th className="pb-2 pr-4 font-medium">Resident</th>
                      <th className="pb-2 pr-4 font-medium">Flat</th>
                      {isAdmin && <th className="pb-2 pr-4 font-medium">Monthly usage</th>}
                      <th className="pb-2 font-medium text-right">Allocated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {preview
                      .slice()
                      .sort((a, b) => b.amount - a.amount)
                      .map((s) => {
                        const member = residents.find((m) => m.id === s.userId);
                        return (
                          <tr key={s.userId}>
                            <td className="py-2.5 pr-4 font-medium text-stone-900">{s.userName}</td>
                            <td className="py-2.5 pr-4 text-stone-600">{s.flatNumber}</td>
                            {isAdmin && <td className="py-2.5 pr-4 text-stone-600">{num(member?.monthlyConsumption ?? 0)} kWh</td>}
                            <td className="py-2.5 text-right font-semibold text-emerald-700">{inr(s.amount)}</td>
                          </tr>
                        );
                      })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-stone-200">
                      <td colSpan={isAdmin ? 3 : 2} className="pt-3 text-right text-sm font-semibold text-stone-700">Total</td>
                      <td className="pt-3 text-right text-sm font-bold text-emerald-700">{inr(preview.reduce((s, x) => s + x.amount, 0))}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </Card>

          <Card className="mt-6 p-6">
            <h2 className="text-lg font-semibold text-stone-900">Previous allocations</h2>
            {pastRuns.length === 0 ? (
              <p className="mt-2 text-sm text-stone-500">No allocations recorded yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {pastRuns.map((run) => (
                  <details key={run.id} className="group rounded-xl border border-stone-200 open:bg-stone-50">
                    <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">{monthLabel(run.month)} · <span className="font-medium capitalize text-stone-600">{run.method} method</span></p>
                        <p className="text-xs text-stone-500">Gross {inr(run.totalSavings)} · reserve {inr(run.maintenanceReserve)} · recorded {dateLabel(run.createdAt)}</p>
                      </div>
                      <p className="text-sm font-bold text-emerald-700">{inr(run.totalSavings - run.maintenanceReserve, true)} pool</p>
                    </summary>
                    <div className="border-t border-stone-200 px-4 py-3">
                      <table className="w-full text-sm">
                        <tbody className="divide-y divide-stone-100">
                          {myRunShares(run)
                            .slice()
                            .sort((a, b) => b.amount - a.amount)
                            .map((s) => (
                              <tr key={s.userId}>
                                <td className="py-2 pr-4 text-stone-800">{s.userName} <span className="text-xs text-stone-500">· {s.flatNumber}</span></td>
                                <td className="py-2 text-right font-medium text-stone-900">{inr(s.amount)}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  </details>
                ))}
              </div>
            )}
          </Card>

          <Card className="mt-6 p-5">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <p className="text-sm text-stone-600">
                <strong className="text-stone-900">These are financial allocations only.</strong> SolarShare records how savings are
                shared between residents. It does not transfer money, adjust electricity bills, or move electricity credits —
                any actual settlement happens outside this tool, as decided by your community.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
