import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout, Label, inputClass, primaryButtonClass, FormError } from '@/components/auth';
import { useStore } from '@/lib/store';
import { DEMO_CREDENTIALS } from '@/lib/storage';

export default function Login() {
  const { login } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const submit = () => {
    setError('');
    const res = login(email, password);
    if (!res.ok) {
      setError(res.error ?? 'Sign in failed.');
      return;
    }
    navigate(from, { replace: true });
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(DEMO_CREDENTIALS.password);
    setError('');
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to your SolarShare account"
      footer={
        <>
          New to SolarShare?{' '}
          <Link to="/register" className="font-semibold text-emerald-700 hover:text-emerald-800">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
        <FormError message={error} />
        <div>
          <Label htmlFor="email">Email</Label>
          <input
            id="email"
            type="email"
            className={inputClass}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <Label htmlFor="password">Password</Label>
          <input
            id="password"
            type="password"
            className={inputClass}
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>
        <button type="submit" className={primaryButtonClass}>
          Sign in
        </button>
      </form>

      <div className="mt-6 rounded-xl bg-emerald-50 p-4 ring-1 ring-inset ring-emerald-100">
        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">Try the demo community</p>
        <p className="mt-1 text-xs text-emerald-900">
          Green Residency, Bengaluru — pre-loaded with residents, savings and voting.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fillDemo(DEMO_CREDENTIALS.admin)}
            className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 transition hover:bg-emerald-100"
          >
            Fill admin login
          </button>
          <button
            type="button"
            onClick={() => fillDemo(DEMO_CREDENTIALS.resident)}
            className="rounded-lg bg-white px-3 py-2 text-xs font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 transition hover:bg-emerald-100"
          >
            Fill resident login
          </button>
        </div>
        <p className="mt-2 text-[11px] text-emerald-800">
          Demo password: <code className="font-mono">{DEMO_CREDENTIALS.password}</code>
        </p>
      </div>
    </AuthLayout>
  );
}
