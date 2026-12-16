import { useState } from 'react';
import { User, KeyRound, Home, Gauge, Trash2, RotateCcw, Info } from 'lucide-react';
import { Card, PageHeader } from '@/components/ui';
import { Label, inputClass, FormError } from '@/components/auth';
import { useStore, useApartmentData } from '@/lib/store';
import { useToast } from '@/components/Toast';
import { resetState } from '@/lib/storage';

export default function Settings() {
  const { user, updateProfile, logout } = useStore();
  const { apartment } = useApartmentData();
  const toast = useToast();

  const [name, setName] = useState(user?.name ?? '');
  const [flatNumber, setFlatNumber] = useState(user?.flatNumber ?? '');
  const [monthlyConsumption, setMonthlyConsumption] = useState(String(user?.monthlyConsumption ?? ''));
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  if (!user) return null;

  const save = () => {
    setError('');
    if (password || confirm) {
      if (password !== confirm) { setError('New password and confirmation do not match.'); return; }
    }
    const res = updateProfile({
      name,
      flatNumber,
      monthlyConsumption: Number(monthlyConsumption) || 0,
      password: password || undefined,
    });
    if (!res.ok) { setError(res.error ?? 'Could not update profile.'); return; }
    setPassword('');
    setConfirm('');
    toast('Profile updated.');
  };

  const resetDemo = () => {
    resetState();
    toast('Demo data restored. Signing you out…', 'info');
    setTimeout(logout, 800);
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profile & settings" subtitle="Manage your account details. All data is stored locally in your browser." />

      <Card className="p-6">
        <div className="flex items-center gap-2">
          <User className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold text-stone-900">Profile</h2>
        </div>
        <div className="mt-4 space-y-4">
          <FormError message={error} />
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="set-name">Full name</Label>
              <input id="set-name" className={inputClass} value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-email">Email (read-only)</Label>
              <input id="set-email" className={`${inputClass} bg-stone-50 text-stone-500`} value={user.email} readOnly />
            </div>
            <div>
              <Label htmlFor="set-flat"><span className="inline-flex items-center gap-1.5"><Home className="h-4 w-4 text-emerald-600" /> Flat number</span></Label>
              <input id="set-flat" className={inputClass} value={flatNumber} onChange={(e) => setFlatNumber(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-kwh"><span className="inline-flex items-center gap-1.5"><Gauge className="h-4 w-4 text-emerald-600" /> Monthly electricity usage (kWh)</span></Label>
              <input id="set-kwh" type="number" min={0} className={inputClass} value={monthlyConsumption} onChange={(e) => setMonthlyConsumption(e.target.value)} />
              <p className="mt-1 text-xs text-stone-500">Used for consumption-based benefit allocation.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="set-pass"><span className="inline-flex items-center gap-1.5"><KeyRound className="h-4 w-4 text-emerald-600" /> New password</span></Label>
              <input id="set-pass" type="password" className={inputClass} placeholder="Leave blank to keep current" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="set-confirm">Confirm new password</Label>
              <input id="set-confirm" type="password" className={inputClass} placeholder="Repeat new password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            </div>
          </div>
          <button onClick={save} className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700">
            Save changes
          </button>
        </div>
      </Card>

      <Card className="mt-6 p-6">
        <div className="flex items-center gap-2">
          <Home className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold text-stone-900">Community</h2>
        </div>
        {apartment ? (
          <div className="mt-3 rounded-xl bg-stone-50 p-4 text-sm">
            <p className="font-semibold text-stone-900">{apartment.name}</p>
            <p className="text-stone-600">{apartment.location} · {apartment.flats} flats</p>
            <p className="mt-1 text-stone-500">
              Role: <strong className="capitalize">{user.role}</strong>
              {user.role === 'admin' ? ' — you manage this community.' : ' — joined via the apartment joining code.'}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-stone-500">You haven't joined an apartment community yet.</p>
        )}
      </Card>

      <Card className="mt-6 p-6">
        <div className="flex items-center gap-2">
          <Info className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold text-stone-900">About SolarShare</h2>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          SolarShare is a prototype that helps Indian apartment communities estimate rooftop solar potential, register shared
          solar projects, monitor generation and record fair benefit sharing. All data in this demo lives only in your browser
          (localStorage) — nothing is sent to a server. Savings figures are illustrative estimates; a professional site survey
          is required before any installation. SolarShare is not connected to BESCOM or any electricity utility and does not
          transfer money or electricity credits automatically.
        </p>
      </Card>

      <Card className="mt-6 border-red-200 p-6">
        <div className="flex items-center gap-2">
          <Trash2 className="h-5 w-5 text-red-600" />
          <h2 className="text-lg font-semibold text-stone-900">Reset demo data</h2>
        </div>
        <p className="mt-2 text-sm text-stone-600">
          Restore the original demo community (Green Residency) and erase any accounts, registrations or records you created
          in this browser.
        </p>
        <button onClick={resetDemo} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700">
          <RotateCcw className="h-4 w-4" /> Reset all local data
        </button>
      </Card>
    </div>
  );
}
