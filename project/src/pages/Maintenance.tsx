import { useMemo, useState, type FormEvent } from 'react';
import { CalendarClock, Check, ClipboardList, Plus, Wrench } from 'lucide-react';
import { Card, EmptyState, PageHeader } from '@/components/ui';
import { Label } from '@/components/auth';
import { useStore, useApartmentData } from '@/lib/store';
import { useToast } from '@/components/Toast';
import type { MaintenanceCategory, MaintenanceItem, MaintenanceStatus } from '@/lib/types';
import { dateLabel, inr } from '@/lib/format';

const STATUS_LABEL: Record<MaintenanceStatus, string> = {
  scheduled: 'Scheduled',
  requested: 'Request received',
  'in-progress': 'In progress',
  completed: 'Completed',
};

const CATEGORIES: Array<{ value: MaintenanceCategory; label: string }> = [
  { value: 'cleaning', label: 'Panel cleaning' },
  { value: 'inspection', label: 'Inspection' },
  { value: 'repair', label: 'Repair' },
  { value: 'other', label: 'Other service' },
];

export default function Maintenance() {
  const { state, user, updateState } = useStore();
  const { apartment } = useApartmentData();
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [category, setCategory] = useState<MaintenanceCategory>('repair');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [showSchedule, setShowSchedule] = useState(false);

  const records = useMemo(() => state.maintenanceItems
    .filter((item) => item.apartmentId === apartment?.id)
    .slice()
    .sort((a, b) => (a.dueDate || a.createdAt).localeCompare(b.dueDate || b.createdAt)), [state.maintenanceItems, apartment?.id]);

  if (!user || !apartment) return null;
  const isAdmin = user.role === 'admin';
  const requests = records.filter((item) => item.status === 'requested');
  const upcoming = records.filter((item) => item.status === 'scheduled' || item.status === 'in-progress');
  const history = records.filter((item) => item.status === 'completed');

  const createRecord = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (title.trim().length < 4) { setError('Enter a title with at least four characters.'); return; }
    if (details.trim().length < 8) { setError('Add a short description of at least eight characters.'); return; }
    if (isAdmin && !dueDate) { setError('Choose a service date.'); return; }
    const item: MaintenanceItem = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
      apartmentId: apartment.id,
      title: title.trim(),
      details: details.trim(),
      category,
      status: isAdmin ? 'scheduled' : 'requested',
      dueDate: isAdmin ? dueDate : '',
      createdBy: user.id,
      createdAt: new Date().toISOString(),
    };
    updateState((current) => ({ ...current, maintenanceItems: [item, ...current.maintenanceItems] }));
    setTitle('');
    setDetails('');
    setDueDate('');
    setShowSchedule(false);
    toast(isAdmin ? 'Maintenance service scheduled.' : 'Repair request sent to the apartment administrator.');
  };

  const updateStatus = (item: MaintenanceItem, status: MaintenanceStatus) => {
    if (!isAdmin || status === 'requested') return;
    updateState((current) => ({
      ...current,
      maintenanceItems: current.maintenanceItems.map((record) => record.id === item.id
        ? { ...record, status, completedAt: status === 'completed' ? new Date().toISOString() : undefined }
        : record),
    }));
    toast(`Service record updated to ${STATUS_LABEL[status].toLowerCase()}.`);
  };

  return <div>
    <PageHeader title="Maintenance" subtitle={`Schedules, resident repair requests and service history for ${apartment.name}.`} action={isAdmin ? <button onClick={() => setShowSchedule((visible) => !visible)} className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"><Plus className="h-4 w-4" /> {showSchedule ? 'Close schedule form' : 'Schedule service'}</button> : undefined} />

    {(!isAdmin || showSchedule) && <Card className="mb-5 p-5 sm:p-6">
      <h2 className="font-semibold text-stone-900">{isAdmin ? 'Schedule maintenance' : 'Request a repair'}</h2>
      <p className="mt-1 text-sm text-stone-500">Records are saved in this browser and visible to this apartment community.</p>
      <form onSubmit={createRecord} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="maintenance-title">Service or issue</Label><input id="maintenance-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={90} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-600" placeholder={isAdmin ? 'Quarterly panel cleaning' : 'Water pump room cable check'} /></div>
          <div><Label htmlFor="maintenance-category">Category</Label><select id="maintenance-category" value={category} onChange={(event) => setCategory(event.target.value as MaintenanceCategory)} className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">{CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></div>
          {isAdmin && <div><Label htmlFor="maintenance-due">Planned service date</Label><input id="maintenance-due" type="date" min={new Date().toISOString().slice(0, 10)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm" /></div>}
        </div>
        <div><Label htmlFor="maintenance-details">Details</Label><textarea id="maintenance-details" rows={3} value={details} onChange={(event) => setDetails(event.target.value)} maxLength={500} className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-emerald-600" placeholder="Describe the work, location and relevant access information." /></div>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800">{isAdmin ? 'Add to schedule' : 'Submit repair request'}</button>
      </form>
    </Card>}

    <div className="grid gap-4 sm:grid-cols-3">
      <CountCard label="Open repair requests" value={requests.length} icon={<ClipboardList className="h-5 w-5" />} />
      <CountCard label="Scheduled or in progress" value={upcoming.length} icon={<CalendarClock className="h-5 w-5" />} />
      <CountCard label="Completed service records" value={history.length} icon={<Check className="h-5 w-5" />} />
    </div>

    {isAdmin && <RecordSection title="Resident requests" icon={<ClipboardList className="h-5 w-5" />} empty="There are no open repair requests." items={requests} isAdmin={isAdmin} onStatus={updateStatus} />}
    <RecordSection title="Upcoming and active work" icon={<CalendarClock className="h-5 w-5" />} empty="No maintenance has been scheduled." items={upcoming} isAdmin={isAdmin} onStatus={updateStatus} />
    <RecordSection title="Service history" icon={<Wrench className="h-5 w-5" />} empty="Completed services will appear here." items={history} isAdmin={false} onStatus={updateStatus} />
    <p className="mt-5 text-xs text-stone-500">Maintenance records are demo tracking data. Contracting, payments and equipment monitoring happen outside SolarShare.</p>
  </div>;
}

function RecordSection({ title, icon, empty, items, isAdmin, onStatus }: { title: string; icon: React.ReactNode; empty: string; items: MaintenanceItem[]; isAdmin: boolean; onStatus: (item: MaintenanceItem, status: MaintenanceStatus) => void }) {
  return <Card className="mt-5 p-5 sm:p-6">
    <div className="flex items-center gap-2"><span className="text-emerald-700">{icon}</span><h2 className="font-semibold text-stone-900">{title}</h2></div>
    {items.length === 0 ? <div className="mt-4"><EmptyState icon={<Wrench className="h-7 w-7" />} title={title} body={empty} /></div> : <div className="mt-3 divide-y divide-stone-100">
      {items.map((item) => <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-semibold text-stone-900">{item.title}</h3><span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-600">{STATUS_LABEL[item.status]}</span></div><p className="mt-1 text-sm text-stone-600">{item.details}</p><p className="mt-1 text-xs capitalize text-stone-500">{item.category.replace('-', ' ')}{item.dueDate ? ` · planned ${dateLabel(item.dueDate)}` : ` · requested ${dateLabel(item.createdAt)}`}{item.completedAt ? ` · completed ${dateLabel(item.completedAt)}` : ''}{item.costInr !== undefined ? ` · recorded cost ${inr(item.costInr)}` : ''}</p></div>
        {isAdmin && item.status !== 'completed' && <select aria-label={`Update status for ${item.title}`} value={item.status} onChange={(event) => onStatus(item, event.target.value as MaintenanceStatus)} className="rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs"><option value="requested">Request received</option><option value="scheduled">Scheduled</option><option value="in-progress">In progress</option><option value="completed">Completed</option></select>}
      </div>)}
    </div>}
  </Card>;
}

function CountCard({ label, value, icon }: { label: string; value: number; icon: React.ReactNode }) {
  return <Card className="p-4"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">{icon}</span><div><p className="text-xs text-stone-500">{label}</p><p className="text-xl font-bold text-stone-900">{value}</p></div></div></Card>;
}
