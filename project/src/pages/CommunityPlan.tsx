import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, CircleAlert, HandCoins, Scale, Sun, WalletCards } from 'lucide-react';
import { Card, PageHeader, StatCard } from '@/components/ui';
import { inr, kwh, num } from '@/lib/format';
import { useApartmentData, useStore } from '@/lib/store';
import { createDefaultSolarPlan, calculateSolarPlan } from '@/lib/solarPlanning';
import type { CommunitySolarPlan } from '@/lib/types';
import { useToast } from '@/components/Toast';

const SOURCE_FIELDS = [
  ['associationReserveInr', 'Association solar reserve'],
  ['approvedCapitalContributionsInr', 'Approved capital contributions'],
  ['associationFinancingInr', 'Association financing'],
  ['pledgedInr', 'Pledged amount, tracked separately'],
  ['receivedInr', 'Amount received, tracked only'],
] as const;

export default function CommunityPlan() {
  const { state, user, updateState } = useStore();
  const { apartment, project, members } = useApartmentData();
  const toast = useToast();
  const residents = members.filter((member) => member.role === 'resident');
  const residentKey = residents.map((resident) => resident.id).join('|');
  const savedPlan = state.solarPlans.find((plan) => plan.apartmentId === apartment?.id);
  const initialPlan = useMemo(() => apartment && project
    ? savedPlan ?? createDefaultSolarPlan(apartment, project, residents)
    : null,
  // A compact resident key prevents this derived configuration from changing on unrelated renders.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  [apartment?.id, project?.rooftopArea, project?.usableArea, project?.panelWattage, project?.costPerKw, project?.recommendedPanelCount, residentKey, savedPlan]);
  const [draft, setDraft] = useState<CommunitySolarPlan | null>(initialPlan);
  const [error, setError] = useState('');

  useEffect(() => setDraft(initialPlan), [initialPlan]);

  if (!apartment || !project || !draft) return null;

  const summary = calculateSolarPlan(draft, project, residents);
  const residentRows = summary.residents;
  const eligible = residents.filter((resident) => draft.individualEligibleUserIds.includes(resident.id));
  const totalCommonShare = residents.reduce((total, resident) => total + (draft.commonCapitalShares[resident.id] ?? 0), 0);
  const totalIndividualShare = eligible.reduce((total, resident) => total + (draft.individualCapitalShares[resident.id] ?? 0), 0);
  const hasUnassignedCommonShares = residents.some((resident) => !Object.prototype.hasOwnProperty.call(draft.commonCapitalShares, resident.id));

  const setValue = <K extends keyof CommunitySolarPlan>(key: K, value: CommunitySolarPlan[K]) => {
    setDraft((current) => current ? { ...current, [key]: value } : current);
    setError('');
  };

  const setMoney = (key: 'commonAreaCostInr' | 'individualSolarCostInr' | 'associationReserveInr' | 'approvedCapitalContributionsInr' | 'associationFinancingInr' | 'pledgedInr' | 'receivedInr', value: number) => {
    setValue(key, Math.max(0, value));
  };

  const toggleResident = (residentId: string, checked: boolean) => {
    const ids = checked
      ? [...draft.individualEligibleUserIds, residentId]
      : draft.individualEligibleUserIds.filter((id) => id !== residentId);
    const nextShares = Object.fromEntries(ids.map((id) => [id, ids.length ? 100 / ids.length : 0]));
    setDraft({ ...draft, individualEligibleUserIds: ids, individualCapitalShares: nextShares });
    setError('');
  };

  const setShare = (account: 'commonCapitalShares' | 'individualCapitalShares', residentId: string, value: number) => {
    setDraft({ ...draft, [account]: { ...draft[account], [residentId]: Math.max(0, Math.min(100, value)) } });
    setError('');
  };

  const savePlan = () => {
    if (!draft.isConfigured && user?.role !== 'admin') return;
    if (residents.length && (hasUnassignedCommonShares || Math.abs(totalCommonShare - 100) > 0.1)) {
      setError(hasUnassignedCommonShares ? 'Review the common-area capital share for each current resident before saving.' : 'Common-area capital shares must total 100 percent.');
      return;
    }
    if (eligible.length && Math.abs(totalIndividualShare - 100) > 0.1) {
      setError('Individual-solar capital shares must total 100 percent.');
      return;
    }
    if (draft.individualSolarCostInr > 0 && eligible.length === 0) {
      setError('Add at least one eligible participant before assigning individual-solar costs.');
      return;
    }
    if (draft.approvalsRecorded && !draft.approvalReference.trim()) {
      setError('Add the external approval reference before recording approval.');
      return;
    }
    const saved = { ...draft, approvalReference: draft.approvalReference.trim(), isConfigured: true, updatedAt: new Date().toISOString() };
    updateState((current) => ({
      ...current,
      solarPlans: current.solarPlans.some((plan) => plan.apartmentId === apartment.id)
        ? current.solarPlans.map((plan) => plan.apartmentId === apartment.id ? saved : plan)
        : [...current.solarPlans, saved],
    }));
    setDraft(saved);
    toast('Community solar plan saved.');
  };

  const isAdmin = user?.role === 'admin';
  const receivedPct = summary.totalProjectCostInr > 0 ? Math.min(100, (draft.receivedInr / summary.totalProjectCostInr) * 100) : 0;

  return <div>
    <PageHeader title="Community solar plan" subtitle={`Demand, proposed allocation, approved contribution shares and funding for ${apartment.name}.`} />
    <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
      Proposed estimates only. Individual-flat solar allocation and bill credits require the applicable BESCOM and Karnataka regulatory approvals, metering and settlement arrangements. SolarShare does not transfer electricity or change utility bills.
    </div>

    {!draft.isConfigured && <div className="mb-5 flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-4 py-3 text-sm text-stone-700"><CircleAlert className="h-4 w-4 shrink-0 text-amber-600" /> The administrator has not saved a community plan yet. Values below are starting estimates.</div>}

    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard icon={<Sun className="h-5 w-5" />} label="Estimated monthly generation" value={kwh(summary.totalGenerationKwh)} sub="From the saved rooftop project" />
      <StatCard icon={<HandCoins className="h-5 w-5" />} label="Community demand" value={kwh(summary.totalDemandKwh)} sub={`Common ${kwh(draft.commonAreaDemandKwh)}, eligible flats ${kwh(summary.individualDemandKwh)}`} />
      <StatCard icon={<Scale className="h-5 w-5" />} label="Project budget" value={inr(summary.totalProjectCostInr, true)} sub="Common and individual accounts" />
      <StatCard icon={<WalletCards className="h-5 w-5" />} label="Funding gap" value={inr(summary.fundingGapInr, true)} sub={`${inr(draft.receivedInr, true)} received, recorded separately`} />
    </div>

    {isAdmin && <Card className="mt-5 p-5 sm:p-6">
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-semibold text-stone-900">Configure demand, accounts and funding</h2><p className="mt-1 text-sm text-stone-500">Consumption-based shares estimate monthly solar allocation. Capital shares stay fixed to this saved agreement.</p></div><span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-medium text-stone-600">Local demo record</span></div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MoneyInput label="Common-area monthly demand" unit="kWh" value={draft.commonAreaDemandKwh} onChange={(value) => setValue('commonAreaDemandKwh', Math.max(0, value))} />
        <MoneyInput label="Solar assigned to common areas" unit="kWh / month" value={draft.commonAreaSolarKwh} onChange={(value) => setValue('commonAreaSolarKwh', Math.max(0, value))} />
        <MoneyInput label="Common-area project cost" unit="INR" value={draft.commonAreaCostInr} onChange={(value) => setMoney('commonAreaCostInr', value)} />
        <MoneyInput label="Individual-flat project cost" unit="INR" value={draft.individualSolarCostInr} onChange={(value) => setMoney('individualSolarCostInr', value)} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section>
          <h3 className="font-semibold text-stone-900">Common-area funding sources</h3>
          <p className="mt-1 text-xs text-stone-500">Shared facilities use an approved flat share, not an electricity-consumption exemption.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {SOURCE_FIELDS.map(([key, label]) => <MoneyInput key={key} label={label} unit="INR" value={draft[key]} onChange={(value) => setMoney(key, value)} />)}
          </div>
          <p className="mt-3 rounded-lg bg-stone-50 px-3 py-2 text-sm text-stone-700">Planned sources: <strong>{inr(summary.plannedFundingInr)}</strong>. Pledged and received amounts are tracking fields and are not added a second time.</p>
        </section>
        <section>
          <h3 className="font-semibold text-stone-900">Eligible individual-flat participation</h3>
          <p className="mt-1 text-xs text-stone-500">Proposed generation follows eligible monthly consumption. Capital contribution percentages are a separate saved agreement.</p>
          <div className="mt-3 overflow-x-auto rounded-lg border border-stone-200">
            <table className="w-full text-left text-xs"><thead className="bg-stone-50 text-stone-500"><tr><th className="px-3 py-2">Resident</th><th className="px-3 py-2">Participates</th><th className="px-3 py-2">Common share</th><th className="px-3 py-2">Individual share</th></tr></thead>
              <tbody className="divide-y divide-stone-100">{residents.map((resident) => {
                const participates = draft.individualEligibleUserIds.includes(resident.id);
                return <tr key={resident.id}><td className="px-3 py-2 font-medium text-stone-800">{resident.name}<span className="block text-stone-500">Flat {resident.flatNumber}</span></td>
                  <td className="px-3 py-2"><input aria-label={`Individual solar participation for ${resident.name}`} type="checkbox" checked={participates} onChange={(event) => toggleResident(resident.id, event.target.checked)} /></td>
                  <td className="px-3 py-2"><ShareInput label={`Common capital share for ${resident.name}`} value={draft.commonCapitalShares[resident.id] ?? 0} onChange={(value) => setShare('commonCapitalShares', resident.id, value)} /></td>
                  <td className="px-3 py-2"><ShareInput label={`Individual capital share for ${resident.name}`} value={participates ? draft.individualCapitalShares[resident.id] ?? 0 : 0} disabled={!participates} onChange={(value) => setShare('individualCapitalShares', resident.id, value)} /></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-stone-500">Common shares total {num(totalCommonShare, 1)}%{hasUnassignedCommonShares ? ', including an unassigned current resident' : ''}. Eligible individual shares total {num(totalIndividualShare, 1)}%.</p>
        </section>
      </div>

      <div className="mt-5 grid gap-3 rounded-xl border border-stone-200 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
        <label className="flex items-center gap-2 text-sm font-medium text-stone-800"><input type="checkbox" checked={draft.approvalsRecorded} onChange={(event) => setValue('approvalsRecorded', event.target.checked)} /> External approval recorded</label>
        <input value={draft.approvalReference} onChange={(event) => setValue('approvalReference', event.target.value)} placeholder="Approval or metering reference, if recorded" className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-600" />
        <p className="text-xs text-stone-500 sm:col-span-2">This is an administrator-maintained reference. SolarShare does not verify approvals or connect to BESCOM or a DISCOM.</p>
      </div>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <button onClick={savePlan} className="mt-5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">Save community plan</button>
    </Card>}

    <div className="mt-5 grid gap-5 xl:grid-cols-2">
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold text-stone-900">Separate solar accounts</h2>
        <p className="mt-1 text-sm text-stone-500">The common-area system and the proposed individual-flat pool are planned separately.</p>
        <div className="mt-4 space-y-3">
          <AccountRow title="Common areas" description="Lifts, pumps, corridor lights, security lights and shared facilities" demand={draft.commonAreaDemandKwh} generation={summary.commonAreaGenerationKwh} coverage={summary.commonAreaCoveragePct} cost={draft.commonAreaCostInr} />
          <AccountRow title="Eligible individual flats" description={`${eligible.length} participating flats, weighted by eligible monthly consumption`} demand={summary.individualDemandKwh} generation={summary.individualGenerationKwh} coverage={summary.individualCoveragePct} cost={draft.individualSolarCostInr} />
        </div>
      </Card>
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold text-stone-900">Funding progress</h2>
        <p className="mt-1 text-sm text-stone-500">Sources are planned by the association. SolarShare does not hold or transfer funds.</p>
        <div className="mt-4 flex items-end justify-between gap-3"><div><p className="text-xs text-stone-500">Recorded received</p><p className="text-2xl font-bold text-stone-900">{inr(draft.receivedInr, true)}</p></div><p className="text-right text-sm text-stone-600">of {inr(summary.totalProjectCostInr, true)}</p></div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${receivedPct}%` }} /></div>
        <div className="mt-4 grid grid-cols-2 gap-3"><MiniMetric label="Committed source plan" value={inr(summary.plannedFundingInr, true)} /><MiniMetric label="Still to plan" value={inr(summary.fundingGapInr, true)} /><MiniMetric label="Pledged, not received" value={inr(draft.pledgedInr, true)} /><MiniMetric label="Funding surplus" value={inr(summary.fundingSurplusInr, true)} /></div>
      </Card>
    </div>

    <Card className="mt-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-stone-900">Fair contribution and proposed individual allocation</h2><p className="mt-1 text-sm text-stone-500">Monthly energy allocation follows consumption. One-time capital contributions follow the saved funding agreement.</p></div><span className={`rounded-full px-3 py-1 text-xs font-semibold ${draft.approvalsRecorded ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{draft.approvalsRecorded ? 'Approval reference recorded' : 'Proposed, approval required'}</span></div>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="border-b border-stone-200 text-left text-xs uppercase text-stone-500"><tr><th className="pb-2 pr-3">Resident</th><th className="pb-2 pr-3">Monthly use</th><th className="pb-2 pr-3">Proposed solar</th><th className="pb-2 pr-3">Common capital</th><th className="pb-2 pr-3">Individual capital</th><th className="pb-2 pr-3">Total contribution</th><th className="pb-2">Est. monthly savings</th></tr></thead>
        <tbody className="divide-y divide-stone-100">{residentRows.map((row) => <tr key={row.user.id} className={!row.eligible ? 'text-stone-400' : 'text-stone-700'}><td className="py-3 pr-3 font-medium">{row.user.name}<span className="block text-xs font-normal">Flat {row.user.flatNumber}{!row.eligible && ' · not participating'}</span></td><td className="py-3 pr-3">{kwh(row.user.monthlyConsumption)}</td><td className="py-3 pr-3">{row.eligible ? kwh(row.proposedKwh) : '0 kWh'}</td><td className="py-3 pr-3">{inr(row.commonContributionInr)}</td><td className="py-3 pr-3">{inr(row.individualContributionInr)}</td><td className="py-3 pr-3 font-semibold">{inr(row.totalContributionInr)}</td><td className="py-3 font-semibold text-emerald-800">{inr(row.estimatedSavingsInr)}</td></tr>)}</tbody>
      </table></div>
      <div className="mt-4 flex items-start gap-2 rounded-lg bg-stone-50 px-3 py-3 text-xs leading-relaxed text-stone-600"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" /> Flat allocation = flat consumption divided by eligible participating consumption, multiplied by the individual solar pool. The example tariff is INR 8 per kWh. Common-area capital shares include every resident according to the saved maintenance agreement, regardless of consumption.</div>
      {draft.approvalReference && <p className="mt-2 text-xs text-stone-500">Admin-recorded external reference: {draft.approvalReference}</p>}
      {!draft.isConfigured && <p className="mt-2 text-xs text-amber-800">Starting estimates are not a community-approved plan.</p>}
    </Card>
  </div>;
}

function MoneyInput({ label, unit, value, onChange }: { label: string; unit: string; value: number; onChange: (value: number) => void }) {
  return <label className="block text-xs font-medium text-stone-600">{label}<span className="ml-1 text-stone-400">({unit})</span><input type="number" min={0} step="any" value={value} onChange={(event) => onChange(Math.max(0, Number(event.target.value) || 0))} className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" /></label>;
}

function ShareInput({ label, value, disabled, onChange }: { label: string; value: number; disabled?: boolean; onChange: (value: number) => void }) {
  return <input aria-label={label} type="number" min={0} max={100} step="0.1" disabled={disabled} value={value} onChange={(event) => onChange(Number(event.target.value) || 0)} className="w-20 rounded border border-stone-300 px-2 py-1 text-right text-xs disabled:bg-stone-100" />;
}

function AccountRow({ title, description, demand, generation, coverage, cost }: { title: string; description: string; demand: number; generation: number; coverage: number; cost: number }) {
  return <div className="rounded-xl border border-stone-200 p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="text-sm font-semibold text-stone-900">{title}</h3><p className="mt-1 text-xs text-stone-500">{description}</p></div><p className="text-sm font-semibold text-stone-900">{inr(cost, true)} project cost</p></div><div className="mt-3 grid grid-cols-3 gap-2 text-xs"><MiniMetric label="Monthly demand" value={kwh(demand)} /><MiniMetric label="Solar assigned" value={kwh(generation)} /><MiniMetric label="Coverage estimate" value={`${num(coverage, 0)}%`} /></div></div>;
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-stone-50 p-3"><p className="text-[11px] text-stone-500">{label}</p><p className="mt-1 text-sm font-semibold text-stone-800">{value}</p></div>;
}
