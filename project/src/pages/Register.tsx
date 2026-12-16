import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthLayout, Label, inputClass, primaryButtonClass, FormError } from '@/components/auth';
import { useStore } from '@/lib/store';

export default function Register() {
  const { register } = useStore();
  const navigate = useNavigate();
  const [role, setRole] = useState<'admin' | 'resident'>('resident');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [flatNumber, setFlatNumber] = useState('');
  const [monthlyConsumption, setMonthlyConsumption] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    setError('');
    const res = register({
      name,
      email,
      password,
      role,
      flatNumber: role === 'admin' ? 'Office' : flatNumber,
      monthlyConsumption: Number(monthlyConsumption) || 0,
    });
    if (!res.ok) {
      setError(res.error ?? 'Registration failed.');
      return;
    }
    navigate(role === 'admin' ? '/apartment/new' : '/join', { replace: true });
  };

  const roleOption = (value: 'admin' | 'resident', title: string, body: string) => (
    <button
      key={value}
      type="button"
      onClick={() => setRole(value)}
      className={`flex-1 rounded-xl border p-3 text-left transition ${
        role === value ? 'border-emerald-600 bg-emerald-50 ring-1 ring-inset ring-emerald-600' : 'border-stone-300 bg-white hover:border-stone-400'
      }`}
    >
      <p className={`text-sm font-semibold ${role === value ? 'text-emerald-800' : 'text-stone-800'}`}>{title}</p>
      <p className="mt-0.5 text-xs text-stone-600">{body}</p>
    </button>
  );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join as an apartment admin or a resident"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 hover:text-emerald-800">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
        <FormError message={error} />
        <div className="flex gap-3">
          {roleOption('resident', 'Resident', 'Join an existing apartment with a code')}
          {roleOption('admin', 'Apartment Admin', 'Register and manage a community')}
        </div>
        <div>
          <Label htmlFor="name">Full name</Label>
          <input id="name" className={inputClass} placeholder="e.g. Priya Sharma" value={name} onChange={(e) => setName(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="email">Email</Label>
          <input id="email" type="email" className={inputClass} placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <input id="password" type="password" className={inputClass} placeholder="At least 8 characters" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </div>
        {role === 'resident' && (
          <>
            <div>
              <Label htmlFor="flat">Flat number</Label>
              <input id="flat" className={inputClass} placeholder="e.g. A-204" value={flatNumber} onChange={(e) => setFlatNumber(e.target.value)} required />
            </div>
            <div>
              <Label htmlFor="consumption">Monthly electricity usage (kWh)</Label>
              <input
                id="consumption"
                type="number"
                min={1}
                className={inputClass}
                placeholder="e.g. 320"
                value={monthlyConsumption}
                onChange={(e) => setMonthlyConsumption(e.target.value)}
                required
              />
              <p className="mt-1 text-xs text-stone-500">Used for consumption-based benefit allocation. You can change it later in settings.</p>
            </div>
          </>
        )}
        {role === 'admin' && (
          <p className="rounded-xl bg-stone-50 px-4 py-3 text-xs text-stone-600">
            After signing up you'll register your apartment and receive a unique joining code to share with residents.
          </p>
        )}
        <button type="submit" className={primaryButtonClass}>
          Create account
        </button>
      </form>
    </AuthLayout>
  );
}
