import { useMemo, useState } from 'react';
import { Zap, IndianRupee, Sun, CalendarDays, Leaf, PanelTop, PiggyBank, TrendingUp } from 'lucide-react';
import { Card, StatCard, PageHeader, DemoBadge } from '@/components/ui';
import { ASSUMPTIONS, calculateSolar, type CalcInputs } from '@/lib/calculator';
import { inr, kwh, num } from '@/lib/format';
import { useApartmentData } from '@/lib/store';
import { useToast } from '@/components/Toast';
import { useStore } from '@/lib/store';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';

const PRESETS: Array<{ label: string; inputs: CalcInputs }> = [
  { label: 'Green Residency demo (300 m² usable)', inputs: { rooftopArea: 500, usableArea: 300, panelWattage: 550, costPerKw: 60000 } },
  { label: 'Small block (150 m² usable)', inputs: { rooftopArea: 250, usableArea: 150, panelWattage: 540, costPerKw: 55000 } },
  { label: 'Large community (600 m² usable)', inputs: { rooftopArea: 900, usableArea: 600, panelWattage: 600, costPerKw: 62000 } },
];
type CalcField = Exclude<keyof CalcInputs, 'panelCount'>;

export default function Calculator() {
  const { project, apartment } = useApartmentData();
  const toast = useToast();
  const { user, updateState } = useStore();

  const [inputs, setInputs] = useState<CalcInputs>(
    project
      ? { rooftopArea: project.rooftopArea, usableArea: project.usableArea, panelWattage: project.panelWattage, costPerKw: project.costPerKw, panelCount: project.recommendedPanelCount }
      : PRESETS[0].inputs,
  );
  const [touched, setTouched] = useState(false);

  const result = useMemo(() => calculateSolar(inputs), [inputs]);

  const set = (key: CalcField) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(e.target.value);
    setInputs((prev) => ({ ...prev, [key]: Number.isFinite(v) ? v : 0, panelCount: undefined }));
    setTouched(true);
  };

  const field = (label: string, id: CalcField, unit: string, hint?: string) => (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-stone-700">
        {label} <span className="font-normal text-stone-400">({unit})</span>
      </label>
      <input
        id={id}
        type="number"
        min={0}
        step="any"
        value={inputs[id] || ''}
        onChange={set(id)}
        className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
      />
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
      {touched && inputs[id] <= 0 && <p className="mt-1 text-xs text-red-600">Please enter a value greater than zero.</p>}
    </div>
  );

  const saveToProject = () => {
    if (!user || user.role !== 'admin' || !apartment) return;
    updateState((s) => ({
      ...s,
      projects: s.projects.some((p) => p.apartmentId === apartment.id)
        ? s.projects.map((p) => (p.apartmentId === apartment.id ? { ...p, ...inputs, recommendedPanelCount: inputs.panelCount } : p))
        : [
            ...s.projects,
            { apartmentId: apartment.id, ...inputs, status: 'planned' as const, installedKw: 0, createdAt: new Date().toISOString() },
          ],
    }));
    toast('Calculator values saved to your solar project.');
  };

  const chartData = result
    ? [
        { name: 'Daily', gen: Math.round(result.dailyGen) },
        { name: 'Monthly', gen: Math.round(result.monthlyGen) },
        { name: 'Yearly', gen: Math.round(result.annualGen) },
      ]
    : [];

  return (
    <div>
      <PageHeader
        title="Rooftop Solar Calculator"
        subtitle="Estimate your community's solar potential from rooftop area and local costs."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card className="p-6 lg:col-span-2">
          <h2 className="text-lg font-semibold text-stone-900">Your inputs</h2>
          {apartment && <p className="mt-1 text-sm text-stone-500">Pre-filled from {apartment.name}'s project.</p>}
          <div className="mt-5 space-y-4">
            {field('Total rooftop area', 'rooftopArea', 'm²')}
            {field('Usable area (after obstructions)', 'usableArea', 'm²', 'Typically 55–65% of total rooftop area.')}
            {field('Panel wattage', 'panelWattage', 'W', 'Common Indian utility-scale panels: 540–550 W.')}
            {field('Installation cost per kW', 'costPerKw', '₹', 'Typical Indian residential range: ₹50,000–₹70,000 per kW.')}
          </div>

          <div className="mt-5">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Quick presets</p>
            <div className="flex flex-col gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => { setInputs(p.inputs); setTouched(false); }}
                  className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-left text-xs font-medium text-stone-700 transition hover:border-emerald-300 hover:bg-emerald-50"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {user?.role === 'admin' && apartment && (
            <button
              onClick={saveToProject}
              disabled={!result}
              className="mt-5 w-full rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-50"
            >
              Save values to solar project
            </button>
          )}
        </Card>

        <div className="space-y-6 lg:col-span-3">
          {!result ? (
            <Card className="p-8 text-center">
              <Sun className="mx-auto h-10 w-10 text-stone-300" />
              <p className="mt-3 font-semibold text-stone-800">Enter valid inputs to see estimates</p>
              <p className="mt-1 text-sm text-stone-500">
                All fields must be greater than zero, and the usable area must fit at least one panel (≈{ASSUMPTIONS.panelAreaM2} m² each).
              </p>
            </Card>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <StatCard icon={<PanelTop className="h-5 w-5" />} label="Panels required" value={`${num(result.panelCount)} panels`} sub={`${num(inputs.panelWattage)} W each · ${num(result.requiredUsable, 1)} m² used`} />
                <StatCard icon={<Zap className="h-5 w-5" />} label="Total capacity" value={`${num(result.capacityKw, 1)} kW`} sub={`${num(result.usableUtilisation * 100, 0)}% of usable area`} />
                <StatCard icon={<IndianRupee className="h-5 w-5" />} label="Installation cost" value={inr(result.installCost, true)} sub={`${inr(inputs.costPerKw)} per kW`} />
                <StatCard icon={<PiggyBank className="h-5 w-5" />} label="Est. annual savings" value={inr(result.annualSavings, true)} sub={`Payback ≈ ${num(result.paybackYears, 1)} years`} />
              </div>

              <Card className="p-6">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-stone-900">Estimated generation</h2>
                  <DemoBadge>Estimate</DemoBadge>
                </div>
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 20, right: 8, left: 8, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#d6d3d1' }} tick={{ fill: '#78716c', fontSize: 12 }} />
                      <YAxis tickLine={false} axisLine={false} tick={{ fill: '#78716c', fontSize: 12 }} />
                      <Tooltip formatter={(v) => kwh(Number(v))} cursor={{ fill: '#f5f5f4' }} />
                      <Bar dataKey="gen" fill="#059669" radius={[6, 6, 0, 0]} maxBarSize={80}>
                        <LabelList dataKey="gen" position="top" formatter={(v) => kwh(Number(v))} style={{ fill: '#44403c', fontSize: 11, fontWeight: 600 }} /></Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-xl bg-stone-50 p-3 text-center">
                    <CalendarDays className="mx-auto h-4 w-4 text-emerald-600" />
                    <p className="mt-1 text-sm font-bold text-stone-900">{kwh(result.dailyGen)}</p>
                    <p className="text-xs text-stone-500">per day</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-3 text-center">
                    <TrendingUp className="mx-auto h-4 w-4 text-emerald-600" />
                    <p className="mt-1 text-sm font-bold text-stone-900">{kwh(result.monthlyGen)}</p>
                    <p className="text-xs text-stone-500">per month</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-3 text-center">
                    <Leaf className="mx-auto h-4 w-4 text-emerald-600" />
                    <p className="mt-1 text-sm font-bold text-stone-900">{num(result.co2PerYear, 1)} t</p>
                    <p className="text-xs text-stone-500">CO₂ avoided / year</p>
                  </div>
                </div>
              </Card>
            </>
          )}

          <Card className="border-amber-200 bg-amber-50 p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold text-amber-900">Assumptions used in this estimate</h3>
              <DemoBadge>Estimates only</DemoBadge>
            </div>
            <ul className="mt-3 space-y-1.5 text-sm text-amber-900">
              <li>• Each panel occupies ≈{ASSUMPTIONS.panelAreaM2} m² of usable roof area.</li>
              <li>• {ASSUMPTIONS.dailySunHours} average peak-sun hours per day (typical for most of India).</li>
              <li>• Performance ratio of {Math.round(ASSUMPTIONS.performanceRatio * 100)}% accounts for inverter losses, soiling and temperature.</li>
              <li>• Grid tariff of {inr(ASSUMPTIONS.tariffPerKwh)} per kWh for savings calculation.</li>
              <li>• Grid emission factor {ASSUMPTIONS.gridCo2PerKwh} kg CO₂ per kWh.</li>
            </ul>
            <p className="mt-3 border-t border-amber-200 pt-3 text-sm font-semibold text-amber-900">
              These are estimates only. A professional site survey is required to confirm structural feasibility, wiring, tariffs and final pricing.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
