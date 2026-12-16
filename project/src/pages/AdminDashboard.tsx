import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Card, PageHeader } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { calculateSolar } from '@/lib/calculator';
import { inr, num, dateLabel } from '@/lib/format';
import { IndianRupee, Users, Zap, Vote, ArrowRight, UserCheck, ClipboardList, PanelTop, WalletCards, Wrench } from 'lucide-react';
import { StatCard } from '@/components/ui';
import { JoiningCodeCard, ApartmentSummary } from '@/pages/Apartment';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { calculateSolarPlan } from '@/lib/solarPlanning';

export function AdminDashboard() {
  const { state, user } = useStore();
  const { apartment, project, members, pendingRequests } = useApartmentData();

  const latestAlloc = useMemo(
    () => state.allocations.filter((a) => a.apartmentId === apartment?.id).sort((a, b) => b.month.localeCompare(a.month))[0],
    [state.allocations, apartment],
  );

  const openProposals = state.proposals.filter((p) => p.apartmentId === apartment?.id && p.status === 'open');
  const residentCount = members.filter((member) => member.role === 'resident').length;

  const calc = project ? calculateSolar(project) : null;
  const solarPlan = state.solarPlans.find((plan) => plan.apartmentId === apartment?.id);
  const planSummary = solarPlan && project
    ? calculateSolarPlan(solarPlan, project, members.filter((member) => member.role === 'resident'))
    : null;

  const chartData = state.allocations
    .filter((a) => a.apartmentId === apartment?.id)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((a) => ({ month: a.month, savings: a.totalSavings - a.maintenanceReserve }));

  if (!apartment || !user) return null;

  return (
    <div>
      <PageHeader
        title={`Admin dashboard`}
        subtitle={`Welcome back, ${user.name.split(' ')[0]}. Here's an overview of ${apartment.name}.`}
        action={<div className="flex flex-wrap gap-2"><Link to="/planner" className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 px-4 py-2.5 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50">Plan rooftop</Link><Link to="/allocation" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">Run allocation <ArrowRight className="h-4 w-4" /></Link></div>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard icon={<Users className="h-5 w-5" />} label="Registered residents" value={num(residentCount)} sub={`${pendingRequests.length} pending request(s)`} />
        <StatCard icon={<Zap className="h-5 w-5" />} label="Planned capacity" value={calc ? `${num(calc.capacityKw, 1)} kW` : 'Not set'} sub={calc ? `${num(calc.panelCount)} panels` : 'Use the calculator'} />
        <StatCard icon={<IndianRupee className="h-5 w-5" />} label="Latest allocation net savings" value={latestAlloc ? inr(latestAlloc.totalSavings - latestAlloc.maintenanceReserve, true) : '—'} sub={latestAlloc ? `${latestAlloc.month} · hybrid` : ''} />
        <StatCard icon={<Vote className="h-5 w-5" />} label="Open proposals" value={num(openProposals.length)} sub={openProposals.length ? 'Voting in progress' : 'No active voting'} />
        <StatCard icon={<WalletCards className="h-5 w-5" />} label="Project funding gap" value={planSummary ? inr(planSummary.fundingGapInr, true) : 'Not planned'} sub={planSummary ? `${inr(solarPlan?.receivedInr ?? 0, true)} received` : 'Configure the community plan'} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <h2 className="mb-1 text-lg font-semibold text-stone-900">Net resident savings per month</h2>
            <p className="mb-4 text-sm text-stone-500">After maintenance reserve. Simulated demo data.</p>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                  <defs>
                    <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                  <XAxis dataKey="month" tickLine={false} axisLine={{ stroke: '#d6d3d1' }} tick={{ fill: '#78716c', fontSize: 12 }} tickFormatter={(m: string) => m.slice(5) + '/' + m.slice(2, 4)} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#78716c', fontSize: 12 }} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v) => inr(Number(v))} labelFormatter={(m) => String(m)} cursor={{ stroke: '#a8a29e' }} />
                  <Area type="monotone" dataKey="savings" stroke="#059669" strokeWidth={2.5} fill="url(#savingsGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900">Pending join requests</h2>
              <Link to="/admin/residents" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">Manage residents</Link>
            </div>
            {pendingRequests.length === 0 ? (
              <p className="text-sm text-stone-500">No pending requests right now.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {pendingRequests.slice(0, 4).map((r) => (
                  <li key={r.id} className="flex items-center justify-between py-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-50 text-emerald-700"><UserCheck className="h-4 w-4" /></span>
                      <div>
                        <p className="text-sm font-semibold text-stone-900">{r.userName} <span className="font-normal text-stone-500">· Flat {r.flatNumber}</span></p>
                        <p className="text-xs text-stone-500">Requested {dateLabel(r.createdAt)}</p>
                      </div>
                    </div>
                    <Link to="/admin/residents" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">Review <ArrowRight className="inline h-3.5 w-3.5" /></Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <JoiningCodeCard />
          <ApartmentSummary />
          <Card className="p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Quick actions</p>
            <div className="mt-3 flex flex-col gap-2">
              <Link to="/project" className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 text-sm font-medium text-stone-800 transition hover:bg-emerald-50 hover:text-emerald-800"><span className="inline-flex items-center gap-2"><PanelTop className="h-4 w-4 text-emerald-600" /> Solar project details</span><ArrowRight className="h-4 w-4" /></Link>
              <Link to="/solar-plan" className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 text-sm font-medium text-stone-800 transition hover:bg-emerald-50 hover:text-emerald-800"><span className="inline-flex items-center gap-2"><WalletCards className="h-4 w-4 text-emerald-600" /> Demand, fair shares and funding</span><ArrowRight className="h-4 w-4" /></Link>
              <Link to="/maintenance" className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 text-sm font-medium text-stone-800 transition hover:bg-emerald-50 hover:text-emerald-800"><span className="inline-flex items-center gap-2"><Wrench className="h-4 w-4 text-emerald-600" /> Maintenance schedule</span><ArrowRight className="h-4 w-4" /></Link>
              <Link to="/monitoring" className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 text-sm font-medium text-stone-800 transition hover:bg-emerald-50 hover:text-emerald-800"><span className="inline-flex items-center gap-2"><Zap className="h-4 w-4 text-emerald-600" /> Energy monitoring</span><ArrowRight className="h-4 w-4" /></Link>
              <Link to="/voting" className="flex items-center justify-between rounded-xl bg-stone-50 px-4 py-3 text-sm font-medium text-stone-800 transition hover:bg-emerald-50 hover:text-emerald-800"><span className="inline-flex items-center gap-2"><ClipboardList className="h-4 w-4 text-emerald-600" /> Create proposal</span><ArrowRight className="h-4 w-4" /></Link>
            </div>
          </Card>
          <Card className="p-5 text-sm text-stone-600">
            <p className="font-semibold text-stone-900">Note on estimates</p>
            <p className="mt-1">
              Capacity and savings shown here are calculator estimates with simulated generation data. A professional site
              survey is required before installation. SolarShare does not connect to BESCOM or transfer electricity credits automatically.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
