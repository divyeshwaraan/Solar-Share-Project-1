import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Wallet, Zap, Vote, IndianRupee, TrendingUp, Home, Clock, ArrowRight, Scale } from 'lucide-react';
import { Card, PageHeader, StatCard, DemoBadge } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { calculateSolar } from '@/lib/calculator';
import { inr, kwh, num, monthLabel, dateLabel } from '@/lib/format';
import { calculateSolarPlan } from '@/lib/solarPlanning';

export function ResidentDashboard() {
  const { state, user } = useStore();
  const { apartment, project } = useApartmentData();

  const latestAlloc = useMemo(
    () => state.allocations.filter((a) => a.apartmentId === apartment?.id).sort((a, b) => b.month.localeCompare(a.month))[0],
    [state.allocations, apartment],
  );

  if (!user || !apartment) return null;

  const myTxns = state.transactions.filter((t) => t.userId === user.id).sort((a, b) => b.date.localeCompare(a.date));
  const balance = myTxns.reduce((s, t) => s + t.amount, 0);
  const benefits = myTxns.filter((t) => t.type === 'benefit').reduce((s, t) => s + t.amount, 0);
  const myLatestShare = latestAlloc?.shares.find((s) => s.userId === user.id);

  const calc = project ? calculateSolar(project) : null;
  const plan = state.solarPlans.find((item) => item.apartmentId === apartment.id);
  const planSummary = plan && project
    ? calculateSolarPlan(plan, project, state.users.filter((member) => member.apartmentId === apartment.id && member.role === 'resident'))
    : null;
  const mySolarPlan = planSummary?.residents.find((row) => row.user.id === user.id);
  const openProposals = state.proposals.filter((p) => p.apartmentId === apartment.id && p.status === 'open');
  const myOpenVotes = openProposals.filter((p) => p.votes[user.id] === undefined);

  return (
    <div>
      <PageHeader
        title={`Hello, ${user.name.split(' ')[0]}`}
        subtitle={`Your solar dashboard for ${apartment.name} · Flat ${user.flatNumber}`}
        action={<div className="flex flex-wrap items-center gap-3"><DemoBadge>Demo community data</DemoBadge><Link to="/planner" className="rounded-lg border border-emerald-700 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50">View rooftop plan</Link></div>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Wallet className="h-5 w-5" />} label="Wallet balance" value={inr(balance)} sub={<Link to="/wallet" className="font-semibold text-emerald-700 hover:text-emerald-800">View wallet <ArrowRight className="inline h-3 w-3" /></Link> as unknown as string} />
        <StatCard icon={<IndianRupee className="h-5 w-5" />} label="Benefits credited" value={inr(benefits, true)} sub="Lifetime from allocations" />
        <StatCard icon={<Zap className="h-5 w-5" />} label="Community capacity" value={calc ? `${num(calc.capacityKw, 1)} kW` : '—'} sub={calc ? `${num(calc.panelCount)} panels planned` : 'Not set'} />
        <StatCard icon={<Vote className="h-5 w-5" />} label="Open votes" value={num(openProposals.length)} sub={myOpenVotes.length ? `${myOpenVotes.length} awaiting your vote` : 'All caught up'} />
      </div>

      <Card className="mt-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex items-center gap-2"><Scale className="h-5 w-5 text-emerald-700" /><h2 className="font-semibold text-stone-900">Your proposed solar plan</h2></div><p className="mt-1 text-sm text-stone-500">Flat allocation is based on eligible consumption. Capital contributions follow the saved agreement.</p></div><Link to="/solar-plan" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">Full plan <ArrowRight className="inline h-3.5 w-3.5" /></Link></div>
        {mySolarPlan ? <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <PlanMetric label="Your monthly consumption" value={kwh(user.monthlyConsumption)} />
          <PlanMetric label="Proposed solar allocation" value={mySolarPlan.eligible ? kwh(mySolarPlan.proposedKwh) : 'Not participating'} />
          <PlanMetric label="One-time total contribution" value={inr(mySolarPlan.totalContributionInr, true)} />
          <PlanMetric label="Estimated monthly savings" value={inr(mySolarPlan.estimatedSavingsInr, true)} />
        </div> : <p className="mt-3 text-sm text-stone-500">Your association has not configured a solar allocation plan.</p>}
        <p className="mt-3 text-xs text-amber-800">These are proposals and estimates. Individual-flat allocation requires external regulatory and metering approvals; SolarShare does not change utility bills.</p>
        {plan && !plan.isConfigured && <p className="mt-1 text-xs text-amber-800">The plan needs administrator review after recent community membership changes.</p>}
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900">Your latest allocation</h2>
              <Link to="/allocation" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">All allocations</Link>
            </div>
            {latestAlloc && myLatestShare ? (
              <div className="rounded-xl bg-emerald-50 p-5 ring-1 ring-inset ring-emerald-100">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm text-emerald-800">{monthLabel(latestAlloc.month)} · <span className="capitalize">{latestAlloc.method}</span> method</p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-900">{inr(myLatestShare.amount)}</p>
                    <p className="text-xs text-emerald-700">Credited {dateLabel(latestAlloc.createdAt)}</p>
                  </div>
                  <div className="text-right text-xs text-emerald-800">
                    <p>Pool: <strong>{inr(latestAlloc.totalSavings - latestAlloc.maintenanceReserve)}</strong></p>
                    <p className="mt-0.5">Reserve: {inr(latestAlloc.maintenanceReserve)}</p>
                    <p className="mt-0.5">Your weight: {num((myLatestShare.weight ?? 0) * 100, 1)}%</p>
                  </div>
                </div>
                <p className="mt-3 border-t border-emerald-200 pt-3 text-xs text-emerald-800">
                  This is a financial allocation recorded by your community — it is not an automatic electricity credit or payment.
                </p>
              </div>
            ) : (
              <p className="text-sm text-stone-500">No allocation has been recorded for you yet.</p>
            )}
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900">Recent transactions</h2>
              <Link to="/wallet" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">Full history</Link>
            </div>
            {myTxns.length === 0 ? (
              <p className="text-sm text-stone-500">No transactions yet.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {myTxns.slice(0, 5).map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-900">{t.description}</p>
                      <p className="text-xs capitalize text-stone-500">{t.type} · {dateLabel(t.date)}</p>
                    </div>
                    <p className={`text-sm font-bold ${t.amount >= 0 ? 'text-emerald-700' : 'text-stone-700'}`}>{t.amount >= 0 ? '+' : '−'}{inr(Math.abs(t.amount))}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-stone-900">Proposals you can vote on</h2>
              <Link to="/voting" className="text-sm font-semibold text-emerald-700 hover:text-emerald-800">All proposals</Link>
            </div>
            {myOpenVotes.length === 0 ? (
              <p className="text-sm text-stone-500">You've voted on all open proposals. Check back for new ones.</p>
            ) : (
              <ul className="space-y-3">
                {myOpenVotes.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-stone-900">{p.title}</p>
                      <p className="text-xs text-stone-500">Closes {dateLabel(p.closesAt)}</p>
                    </div>
                    <Link to="/voting" className="shrink-0 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700">Vote now</Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Home className="h-5 w-5 text-emerald-600" />
              <h3 className="font-semibold text-stone-900">{apartment.name}</h3>
            </div>
            <p className="mt-1 text-sm text-stone-500">{apartment.location}</p>
            {project && (
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-stone-100 pt-3 text-center text-xs">
                <div><p className="font-bold text-stone-900">{project.rooftopArea} m²</p><p className="text-stone-500">rooftop</p></div>
                <div><p className="font-bold text-stone-900">{project.usableArea} m²</p><p className="text-stone-500">usable</p></div>
                <div><p className="font-bold text-stone-900">{project.panelWattage} W</p><p className="text-stone-500">panels</p></div>
              </div>
            )}
          </Card>

          <Card className="p-5"><h3 className="font-semibold text-stone-900">Maintenance</h3><p className="mt-1 text-sm text-stone-500">Review service schedules and submit repair requests.</p><Link to="/maintenance" className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">Open maintenance <ArrowRight className="h-4 w-4" /></Link></Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-600" />
              <h3 className="font-semibold text-stone-900">This month's generation</h3>
            </div>
            {calc ? (
              <>
                <p className="mt-2 text-2xl font-extrabold text-stone-900">{kwh(calc.monthlyGen)}</p>
                <p className="text-xs text-stone-500">Simulated estimate · <Link to="/monitoring" className="font-semibold text-emerald-700">full monitoring</Link></p>
              </>
            ) : (
              <p className="mt-2 text-sm text-stone-500">Project not configured yet.</p>
            )}
          </Card>

          {myOpenVotes.length > 0 && (
            <Card className="border-amber-200 bg-amber-50 p-5">
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-700" />
                <h3 className="font-semibold text-amber-900">Action needed</h3>
              </div>
              <p className="mt-1 text-sm text-amber-900">
                {myOpenVotes.length} open proposal{myOpenVotes.length > 1 ? 's' : ''} awaiting your vote.{' '}
                <Link to="/voting" className="font-bold underline">Vote now</Link>
              </p>
            </Card>
          )}

          <Card className="p-5 text-sm text-stone-600">
            <p className="font-semibold text-stone-900">How your share is worked out</p>
            <p className="mt-1">
              Your community currently uses the <strong className="capitalize">{latestAlloc?.method ?? 'hybrid'}</strong> method.
              Residents' records are private — you can only see your own wallet details.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function PlanMetric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-stone-50 p-3"><p className="text-xs text-stone-500">{label}</p><p className="mt-1 text-sm font-bold text-stone-900">{value}</p></div>;
}
