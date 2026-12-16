import { Zap, Activity, CalendarDays, Gauge, TrendingUp } from 'lucide-react';
import { Card, PageHeader, StatCard, DemoBadge } from '@/components/ui';
import { useApartmentData } from '@/lib/store';
import { kwh, num, monthLabel } from '@/lib/format';
import { ASSUMPTIONS, calculateSolar } from '@/lib/calculator';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const MONTH_FACTOR = [0.85, 0.9, 1.0, 1.05, 1.1, 1.05, 0.95, 0.9, 0.95, 1.0, 0.95, 0.9];

const buildMonthly = (capacityKw: number, months: number) => {
  const now = new Date();
  return Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    const m = d.getMonth();
    const gen = Math.round(capacityKw * ASSUMPTIONS.dailySunHours * ASSUMPTIONS.performanceRatio * MONTH_FACTOR[m] * 30 * 10) / 10;
    return {
      month: `${d.getFullYear()}-${String(m + 1).padStart(2, '0')}`,
      label: monthLabel(`${d.getFullYear()}-${String(m + 1).padStart(2, '0')}`),
      gen,
      expected: Math.round(capacityKw * ASSUMPTIONS.dailySunHours * ASSUMPTIONS.performanceRatio * 30 * 10) / 10,
    };
  });
};

const buildDaily = (capacityKw: number) => {
  const now = new Date();
  return Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (13 - i));
    const jitter = 0.78 + ((d.getDate() * 7) % 30) / 100;
    return {
      label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      gen: Math.round(capacityKw * ASSUMPTIONS.dailySunHours * ASSUMPTIONS.performanceRatio * jitter * 10) / 10,
    };
  });
};

export default function Monitoring() {
  const { apartment, project } = useApartmentData();

  if (!apartment || !project) return null;

  const calc = calculateSolar(project);
  const capacityKw = project.installedKw > 0 ? project.installedKw : (calc?.capacityKw ?? 0);

  const monthly = buildMonthly(capacityKw, 12);
  const daily = buildDaily(capacityKw);

  const totalGen = monthly.reduce((s, m) => s + m.gen, 0);
  const thisMonth = monthly[monthly.length - 1];
  const lastMonth = monthly[monthly.length - 2];
  const momChange = lastMonth ? ((thisMonth.gen - lastMonth.gen) / lastMonth.gen) * 100 : 0;
  const perfRatio = thisMonth.expected > 0 ? thisMonth.gen / thisMonth.expected : 0;

  return (
    <div>
      <PageHeader
        title="Energy monitoring"
        subtitle={`${apartment.name} · ${num(capacityKw, 1)} kW shared rooftop system`}
        action={<DemoBadge>Simulated demo data — no live inverter connected</DemoBadge>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={<Zap className="h-5 w-5" />} label="Today (simulated)" value={kwh(daily[daily.length - 1]?.gen ?? 0)} sub={`${num(capacityKw, 1)} kW capacity`} />
        <StatCard icon={<CalendarDays className="h-5 w-5" />} label="This month" value={kwh(thisMonth.gen)} sub={`${momChange >= 0 ? '+' : ''}${num(momChange, 1)}% vs last month`} />
        <StatCard icon={<Activity className="h-5 w-5" />} label="Total (12 months)" value={kwh(totalGen)} sub="Simulated lifetime generation" />
        <StatCard icon={<Gauge className="h-5 w-5" />} label="Performance index" value={`${num(perfRatio * 100, 0)}%`} sub="Of expected monthly output" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="text-lg font-semibold text-stone-900">Daily generation — last 14 days</h2>
          <p className="mb-4 text-sm text-stone-500">Clear days peak higher; monsoon cloud cover shows as dips.</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={daily} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="dailyGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#d6d3d1' }} tick={{ fill: '#78716c', fontSize: 11 }} interval={2} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#78716c', fontSize: 12 }} />
                <Tooltip formatter={(v) => kwh(Number(v))} cursor={{ stroke: '#a8a29e' }} />
                <Area type="monotone" dataKey="gen" name="Generation" stroke="#d97706" strokeWidth={2.5} fill="url(#dailyGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="text-lg font-semibold text-stone-900">Actual vs expected — last 12 months</h2>
          <p className="mb-4 text-sm text-stone-500">Expected output assumes flat, ideal conditions each month.</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthly} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e4" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: '#d6d3d1' }} tick={{ fill: '#78716c', fontSize: 11 }} interval={1} />
                <YAxis tickLine={false} axisLine={false} tick={{ fill: '#78716c', fontSize: 12 }} />
                <Tooltip formatter={(v) => kwh(Number(v))} cursor={{ fill: '#f5f5f4' }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="expected" name="Expected" fill="#d6d3d1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="gen" name="Simulated actual" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-stone-900">Monthly generation history</h2>
          <span className="inline-flex items-center gap-1.5 text-sm text-stone-500"><TrendingUp className="h-4 w-4 text-emerald-600" /> Peak: {kwh(Math.max(...monthly.map((m) => m.gen)))}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-left text-xs uppercase tracking-wide text-stone-500">
                <th className="pb-2 pr-4 font-medium">Month</th>
                <th className="pb-2 pr-4 font-medium">Generation</th>
                <th className="pb-2 pr-4 font-medium">Expected</th>
                <th className="pb-2 font-medium">Performance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {monthly.slice().reverse().map((m) => {
                const p = m.expected > 0 ? m.gen / m.expected : 0;
                return (
                  <tr key={m.month}>
                    <td className="py-2.5 pr-4 font-medium text-stone-900">{m.label}</td>
                    <td className="py-2.5 pr-4 text-stone-700">{kwh(m.gen)}</td>
                    <td className="py-2.5 pr-4 text-stone-500">{kwh(m.expected)}</td>
                    <td className="py-2.5">
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${p >= 0.95 ? 'bg-emerald-50 text-emerald-700' : p >= 0.85 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>
                        {num(p * 100, 0)}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-6 border-amber-200 bg-amber-50 p-5">
        <h3 className="font-semibold text-amber-900">About this data</h3>
        <p className="mt-2 text-sm text-amber-900">
          All generation figures on this page are <strong>clearly labelled simulated demo data</strong> produced from your project's
          capacity and typical sun-hour patterns for India. SolarShare is not yet integrated with any inverter, net meter or DISCOM
          (including BESCOM). When you install a system, real generation can be connected via your inverter's monitoring portal and
          verified against monthly electricity bills.
        </p>
      </Card>
    </div>
  );
}
