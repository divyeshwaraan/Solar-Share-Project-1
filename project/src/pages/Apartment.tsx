import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, MapPin, Layers, FileText, Copy, Check } from 'lucide-react';
import { AuthLayout, Label, inputClass, primaryButtonClass, FormError } from '@/components/auth';
import { Card, PageHeader, DemoBadge } from '@/components/ui';
import { useStore, useApartmentData } from '@/lib/store';
import { useToast } from '@/components/Toast';
import { inr } from '@/lib/format';

export function RegisterApartment() {
  const { registerApartment } = useStore();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [flats, setFlats] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    const res = registerApartment({ name, location, flats: Number(flats), description });
    if (!res.ok) {
      setError(res.error ?? 'Registration failed.');
      return;
    }
    navigate('/admin', { replace: true });
  };

  return (
    <AuthLayout
      title="Register your apartment"
      subtitle="You'll become the admin and get a unique joining code for residents"
      footer={null}
    >
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
        <FormError message={error} />
        <div>
          <Label htmlFor="apt-name"><span className="inline-flex items-center gap-1.5"><Building2 className="h-4 w-4 text-emerald-600" /> Apartment name</span></Label>
          <input id="apt-name" className={inputClass} placeholder="e.g. Green Residency" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="apt-loc"><span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4 text-emerald-600" /> Location</span></Label>
          <input id="apt-loc" className={inputClass} placeholder="e.g. Whitefield, Bengaluru, Karnataka" value={location} onChange={(e) => setLocation(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="apt-flats"><span className="inline-flex items-center gap-1.5"><Layers className="h-4 w-4 text-emerald-600" /> Number of flats</span></Label>
          <input id="apt-flats" type="number" min={2} className={inputClass} placeholder="e.g. 100" value={flats} onChange={(e) => setFlats(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="apt-desc"><span className="inline-flex items-center gap-1.5"><FileText className="h-4 w-4 text-emerald-600" /> Details (optional)</span></Label>
          <textarea id="apt-desc" rows={3} className={inputClass} placeholder="Anything residents should know about the community or solar plans" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <button type="submit" className={primaryButtonClass}>
          Register apartment
        </button>
      </form>
    </AuthLayout>
  );
}

export function JoinApartment() {
  const { joinApartment } = useStore();
  const { apartment } = useApartmentData();
  const toast = useToast();
  const [code, setCode] = useState('');
  const [flatNumber, setFlatNumber] = useState('');
  const [error, setError] = useState('');

  const pending = apartment ? false : false;

  const submit = () => {
    setError('');
    const res = joinApartment(code, flatNumber);
    if (!res.ok) {
      setError(res.error ?? 'Could not send request.');
      return;
    }
    toast('Join request sent! The apartment admin will review it.');
  };

  if (apartment) {
    return (
      <div>
        <PageHeader title="You're already part of a community" subtitle={apartment.name} />
        <Card className="p-6">
          <p className="text-sm text-stone-600">
            You are a member of {apartment.name}. Use the dashboard navigation to explore your community's solar project.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Join an apartment" subtitle="Enter the unique joining code shared by your apartment admin." />
      <Card className="p-6">
        <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
          <FormError message={error} />
          <div>
            <Label htmlFor="code">Joining code</Label>
            <input
              id="code"
              className={`${inputClass} text-center text-2xl font-bold uppercase tracking-[0.3em]`}
              placeholder="XXXXXX"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              required
            />
            <p className="mt-1 text-xs text-stone-500">6 characters, e.g. GRN246 for the demo community.</p>
          </div>
          <div>
            <Label htmlFor="join-flat">Your flat number</Label>
            <input id="join-flat" className={inputClass} placeholder="e.g. A-204" value={flatNumber} onChange={(e) => setFlatNumber(e.target.value)} required />
          </div>
          <button type="submit" className={primaryButtonClass}>
            Request to join
          </button>
          {pending && <p className="text-sm text-stone-500">Your request is pending admin approval.</p>}
        </form>
      </Card>
    </div>
  );
}

export function JoiningCodeCard() {
  const { apartment } = useApartmentData();
  const toast = useToast();
  const [copied, setCopied] = useState(false);

  if (!apartment) return null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(apartment.joiningCode);
      setCopied(true);
      toast('Joining code copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast('Could not copy automatically — please copy it manually.', 'error');
    }
  };

  return (
    <Card className="p-5">
      <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Resident joining code</p>
      <div className="mt-2 flex items-center justify-between gap-3">
        <p className="text-2xl font-extrabold tracking-[0.2em] text-emerald-700">{apartment.joiningCode}</p>
        <button
          onClick={copy}
          className="flex items-center gap-1.5 rounded-lg bg-stone-100 px-3 py-2 text-xs font-semibold text-stone-700 transition hover:bg-stone-200"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <p className="mt-2 text-xs text-stone-500">Share this code with residents so they can request to join {apartment.name}.</p>
    </Card>
  );
}

export const ApartmentSummary = () => {
  const { apartment, project } = useApartmentData();
  if (!apartment) return null;
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Community</p>
          <p className="text-lg font-bold text-stone-900">{apartment.name}</p>
          <p className="text-sm text-stone-500">{apartment.location} · {apartment.flats} flats</p>
        </div>
        <DemoBadge />
      </div>
      {project && (
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-stone-100 pt-3 text-center text-xs">
          <div><p className="font-bold text-stone-900">{project.rooftopArea} m²</p><p className="text-stone-500">rooftop</p></div>
          <div><p className="font-bold text-stone-900">{project.usableArea} m²</p><p className="text-stone-500">usable</p></div>
          <div><p className="font-bold text-stone-900">{inr(project.costPerKw)}</p><p className="text-stone-500">per kW</p></div>
        </div>
      )}
    </Card>
  );
};
