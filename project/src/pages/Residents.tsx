import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserCheck, X, Check, Search, Wallet, TrendingUp } from 'lucide-react';
import { Card, PageHeader, EmptyState, StatCard } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { inr, dateLabel, num } from '@/lib/format';
import { useToast } from '@/components/Toast';

export function ManageResidents() {
  const { state, updateState } = useStore();
  const { apartment, members, pendingRequests } = useApartmentData();
  const toast = useToast();
  const [query, setQuery] = useState('');

  if (!apartment) return null;

  const decide = (requestId: string, approve: boolean) => {
    const request = pendingRequests.find((item) => item.id === requestId);
    if (!request) {
      toast('This request has already been processed.', 'error');
      return;
    }
    const joiningUser = state.users.find((item) => item.id === request.userId);
    if (approve && !joiningUser) {
      toast('The account for this request could not be found.', 'error');
      return;
    }
    const residents = members.filter((member) => member.role === 'resident');
    if (approve && residents.length >= apartment.flats) {
      toast('This community has reached its registered flat limit.', 'error');
      return;
    }
    if (approve && residents.some((member) => member.id !== request.userId && member.flatNumber.toLowerCase() === request.flatNumber.trim().toLowerCase())) {
      toast('That flat number is already registered in this community.', 'error');
      return;
    }
    updateState((s) => {
      const req = s.joinRequests.find((r) => r.id === requestId);
      if (!req || req.status !== 'pending') return s;
      const users = approve
        ? s.users.map((u) =>
            u.id === req.userId ? { ...u, apartmentId: apartment.id, role: 'resident' as const, flatNumber: req.flatNumber || u.flatNumber } : u,
          )
        : s.users;
      return {
        ...s,
        users,
        solarPlans: approve
          ? s.solarPlans.map((plan) => plan.apartmentId === apartment.id
            ? { ...plan, isConfigured: false, approvalsRecorded: false, approvalReference: '' }
            : plan)
          : s.solarPlans,
        joinRequests: s.joinRequests.map((r) => (r.id === requestId ? { ...r, status: approve ? ('approved' as const) : ('rejected' as const) } : r)),
      };
    });
    toast(approve ? 'Resident approved and added to the community.' : 'Request rejected.');
  };

  const residents = members.filter((member) => member.role === 'resident');
  const filtered = residents.filter(
    (m) => m.name.toLowerCase().includes(query.toLowerCase()) || m.flatNumber.toLowerCase().includes(query.toLowerCase()),
  );

  const totalBenefits = state.transactions
    .filter((t) => t.type === 'benefit' && members.some((m) => m.id === t.userId))
    .reduce((s, t) => s + t.amount, 0);

  return (
    <div>
      <PageHeader title="Manage residents" subtitle={`${residents.length} resident(s) in ${apartment.name}, plus any pending requests.`} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={<UserCheck className="h-5 w-5" />} label="Active members" value={num(residents.length)} sub="Excluding admin" />
        <StatCard icon={<Wallet className="h-5 w-5" />} label="Total benefits credited" value={inr(totalBenefits, true)} sub="All months combined" />
        <StatCard icon={<TrendingUp className="h-5 w-5" />} label="Pending requests" value={num(pendingRequests.length)} sub="Awaiting your decision" />
      </div>

      {pendingRequests.length > 0 && (
        <Card className="mt-6 p-6">
          <h2 className="mb-4 text-lg font-semibold text-stone-900">Pending join requests</h2>
          <ul className="divide-y divide-stone-100">
            {pendingRequests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-semibold text-stone-900">{r.userName}</p>
                  <p className="text-xs text-stone-500">Flat {r.flatNumber} · {r.email} · requested {dateLabel(r.createdAt)}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => decide(r.id, true)} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700">
                    <Check className="h-3.5 w-3.5" /> Approve
                  </button>
                  <button onClick={() => decide(r.id, false)} className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 ring-1 ring-inset ring-stone-300 transition hover:bg-stone-50">
                    <X className="h-3.5 w-3.5" /> Reject
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card className="mt-6 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-stone-900">Residents</h2>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name or flat"
              className="w-56 rounded-xl border border-stone-300 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState icon={<UserCheck className="h-8 w-8" />} title={residents.length === 0 ? 'No residents yet' : 'No matching residents'} body={residents.length === 0 ? 'Share your apartment joining code so residents can request to join.' : 'Try a different name or flat number.'} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
                  <th className="pb-2 pr-4 font-medium">Name</th>
                  <th className="pb-2 pr-4 font-medium">Flat</th>
                  <th className="pb-2 pr-4 font-medium">Monthly usage</th>
                  <th className="pb-2 pr-4 font-medium">Benefits credited</th>
                  <th className="pb-2 pr-4 font-medium">Wallet balance</th>
                  <th className="pb-2 font-medium">Wallet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((m) => {
                  const benefits = state.transactions.filter((t) => t.userId === m.id && t.type === 'benefit').reduce((s, t) => s + t.amount, 0);
                  const balance = state.transactions.filter((t) => t.userId === m.id).reduce((s, t) => s + t.amount, 0);
                  return (
                    <tr key={m.id}>
                      <td className="py-3 pr-4 font-medium text-stone-900">{m.name}</td>
                      <td className="py-3 pr-4 text-stone-600">{m.flatNumber}</td>
                      <td className="py-3 pr-4 text-stone-600">{num(m.monthlyConsumption)} kWh</td>
                      <td className="py-3 pr-4 text-emerald-700 font-medium">{inr(benefits)}</td>
                      <td className="py-3 pr-4 text-stone-700">{inr(balance)}</td>
                      <td className="py-3">
                        <Link to="/admin/wallets" className="font-semibold text-emerald-700 hover:text-emerald-800">View</Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-4 text-xs text-stone-500">
          Residents' individual transaction records are visible to admins for transparency and to each resident on their own wallet page.
        </p>
      </Card>
    </div>
  );
}
