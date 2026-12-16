import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Zap, PanelTop, IndianRupee, ClipboardCheck, CheckCircle2, CircleDashed, MapPin, Ruler } from 'lucide-react';
import { Card, PageHeader, DemoBadge } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { calculateSolar, ASSUMPTIONS } from '@/lib/calculator';
import { inr, kwh, num, dateLabel } from '@/lib/format';
import { useToast } from '@/components/Toast';

const STATUS_STEPS: Array<{ key: 'planned' | 'survey' | 'installed'; label: string; body: string }> = [
  { key: 'planned', label: 'Planned', body: 'Potential estimated and project registered.' },
  { key: 'survey', label: 'Site survey', body: 'Structural and electrical assessment by a professional.' },
  { key: 'installed', label: 'Installed', body: 'System commissioned and generating.' },
];

export default function Project() {
  const { user, updateState } = useStore();
  const { apartment, project } = useApartmentData();
  const toast = useToast();
  const [surveyNote, setSurveyNote] = useState(project?.surveyNote ?? '');

  if (!apartment || !project) return null;

  const calc = calculateSolar(project);
  const stepIndex = STATUS_STEPS.findIndex((s) => s.key === project.status);

  const setStatus = (status: 'planned' | 'survey' | 'installed') => {
    updateState((s) => ({
      ...s,
      projects: s.projects.map((p) =>
        p.apartmentId === apartment.id ? { ...p, status, installedKw: status === 'installed' ? (calc?.capacityKw ?? p.installedKw) : p.installedKw } : p,
      ),
    }));
    toast(`Project status updated to "${STATUS_STEPS.find((x) => x.key === status)?.label}".`);
  };

  return (
    <div>
      <PageHeader
        title="Solar project"
        subtitle={`${apartment.name} · ${apartment.location}`}
        action={<DemoBadge>Simulated project data</DemoBadge>}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-stone-900">Project timeline</h2>
            <div className="mt-5 space-y-0">
              {STATUS_STEPS.map((step, i) => {
                const done = i <= stepIndex;
                const isCurrent = i === stepIndex;
                return (
                  <div key={step.key} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      {done ? <CheckCircle2 className={`h-6 w-6 ${isCurrent ? 'text-emerald-600' : 'text-emerald-500'}`} /> : <CircleDashed className="h-6 w-6 text-stone-300" />}
                      {i < STATUS_STEPS.length - 1 && <div className={`w-0.5 flex-1 ${done ? 'bg-emerald-200' : 'bg-stone-200'}`} />}
                    </div>
                    <div className="pb-6">
                      <p className={`font-semibold ${done ? 'text-stone-900' : 'text-stone-400'}`}>{step.label}</p>
                      <p className={`text-sm ${done ? 'text-stone-600' : 'text-stone-400'}`}>{step.body}</p>
                      {isCurrent && user?.role === 'admin' && (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {stepIndex < 2 && (
                            <button onClick={() => setStatus(STATUS_STEPS[stepIndex + 1].key)} className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700">
                              Mark as {STATUS_STEPS[stepIndex + 1].label.toLowerCase()}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold text-stone-900">System specification</h2>
            <p className="mt-1 text-sm text-stone-500">Based on the rooftop calculator values saved for this project.</p>
            {calc ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <SpecRow icon={<PanelTop className="h-4 w-4" />} label="Panels" value={`${num(calc.panelCount)} × ${project.panelWattage} W`} />
                <SpecRow icon={<Zap className="h-4 w-4" />} label="Capacity" value={`${num(calc.capacityKw, 1)} kW`} />
                <SpecRow icon={<Ruler className="h-4 w-4" />} label="Roof area used" value={`${num(calc.requiredUsable, 0)} of ${project.usableArea} m² usable`} />
                <SpecRow icon={<IndianRupee className="h-4 w-4" />} label="Estimated cost" value={inr(calc.installCost, true)} />
                <SpecRow icon={<Zap className="h-4 w-4" />} label="Est. monthly generation" value={kwh(calc.monthlyGen)} />
                <SpecRow icon={<Zap className="h-4 w-4" />} label="Est. annual generation" value={kwh(calc.annualGen)} />
              </div>
            ) : (
              <p className="mt-4 text-sm text-stone-500">Project values are incomplete — <Link to="/calculator" className="font-semibold text-emerald-700">open the calculator</Link> to set them.</p>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              <Link to="/calculator" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-stone-800 ring-1 ring-inset ring-stone-300 transition hover:bg-stone-50">
                Open calculator
              </Link>
              <Link to="/monitoring" className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
                View monitoring
              </Link>
            </div>
          </Card>

          <Card className="p-6">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-semibold text-stone-900">Site survey record</h2>
            </div>
            <p className="mt-1 text-sm text-stone-500">
              Record the outcome of the professional site survey here. Estimates must be confirmed by a certified installer.
            </p>
            {user?.role === 'admin' ? (
              <>
                <textarea
                  rows={3}
                  value={surveyNote}
                  onChange={(e) => setSurveyNote(e.target.value)}
                  placeholder="e.g. Survey on 12 Jan: roof structurally sound, inverter near B-wing lift room, quoted ₹42.9 L by Sundra Solar."
                  className="mt-4 w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
                />
                <button
                  onClick={() => {
                    if (!surveyNote.trim()) { toast('Please enter a note first.', 'error'); return; }
                    updateState((s) => ({
                      ...s,
                      projects: s.projects.map((p) => p.apartmentId === apartment.id ? { ...p, surveyNote: surveyNote.trim() } : p),
                    }));
                    toast('Survey note saved to the project record.');
                  }}
                  className="mt-3 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700"
                >
                  Save note
                </button>
              </>
            ) : (
              <p className="mt-4 rounded-xl bg-stone-50 px-4 py-3 text-sm text-stone-600">
                {project.surveyNote ? <><strong className="text-stone-800">Admin survey note:</strong> {project.surveyNote}<br /></> : 'No survey note has been saved yet. '}
                Status: <strong>{STATUS_STEPS[stepIndex]?.label ?? 'Not set'}</strong>.
              </p>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-semibold text-stone-900">About this project</h3>
            <div className="mt-3 space-y-2 text-sm text-stone-600">
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {apartment.location}</p>
              <p className="flex items-start gap-2"><Ruler className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Rooftop {project.rooftopArea} m² · usable {project.usableArea} m²</p>
              <p className="flex items-start gap-2"><Zap className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> Panel wattage {project.panelWattage} W</p>
              <p className="flex items-start gap-2"><IndianRupee className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {inr(project.costPerKw)} per kW installed</p>
              <p className="text-stone-500">Registered {dateLabel(project.createdAt)} · {apartment.flats} flats participating</p>
            </div>
          </Card>
          <Card className="border-amber-200 bg-amber-50 p-5">
            <h3 className="font-semibold text-amber-900">Before you rely on these numbers</h3>
            <ul className="mt-2 space-y-1.5 text-sm text-amber-900">
              <li>• Generation uses {ASSUMPTIONS.dailySunHours} sun-hours/day and an {Math.round(ASSUMPTIONS.performanceRatio * 100)}% performance ratio.</li>
              <li>• Actual output depends on shading, orientation, soiling and inverter efficiency.</li>
              <li>• Savings assume a {inr(ASSUMPTIONS.tariffPerKwh)} grid tariff; your actual tariff may differ.</li>
              <li>• SolarShare is not integrated with BESCOM or any DISCOM, and does not transfer electricity credits automatically.</li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

const SpecRow = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
  <div className="flex items-center gap-3 rounded-xl bg-stone-50 p-3.5">
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">{icon}</span>
    <div>
      <p className="text-xs text-stone-500">{label}</p>
      <p className="text-sm font-semibold text-stone-900">{value}</p>
    </div>
  </div>
);
