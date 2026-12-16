import { Link } from 'react-router-dom';
import { Home, Users, BarChart3, Vote, Wallet, ArrowRight, Sun, CheckCircle2, Building2, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui';

const features = [
  {
    icon: Home,
    title: 'Smart Rooftop Planner',
    body: 'Configure roof dimensions and obstacles, preview panel placement, and review a preliminary solar estimate.',
  },
  {
    icon: Building2,
    title: 'Apartment Registration',
    body: 'Register your community, get a unique joining code and bring residents on board with admin approval.',
  },
  {
    icon: BarChart3,
    title: 'Smart Benefit Allocation',
    body: 'Distribute solar savings equally, by consumption, by contribution, or a hybrid mix — with full transparency.',
  },
  {
    icon: Wallet,
    title: 'Savings Wallet',
    body: 'Every resident sees their contributions, credited benefits and maintenance adjustments in one record.',
  },
  {
    icon: TrendingUp,
    title: 'Energy Monitoring',
    body: 'Track daily, monthly and lifetime generation with performance indicators for your solar project.',
  },
  {
    icon: Vote,
    title: 'Community Voting',
    body: 'Proposals, resident voting, live progress and a permanent record of past decisions.',
  },
];

const steps = [
  { n: '1', title: 'Estimate your potential', body: 'Use the calculator with your rooftop area, panel wattage and local cost per kW.' },
  { n: '2', title: 'Register & invite', body: 'The admin registers the apartment and shares the unique joining code with residents.' },
  { n: '3', title: 'Allocate & track', body: 'Run monthly benefit allocations, monitor generation and vote on community decisions.' },
];

export default function Landing() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 lg:px-8 lg:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                <Sun className="h-4 w-4" /> For apartment communities in India
              </span>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
                One Rooftop.
                <br />
                Many Homes.
                <br />
                <span className="text-emerald-600">Shared Benefits.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-stone-600">
                SolarShare helps apartment communities estimate rooftop solar potential, register shared
                solar projects, monitor generation and distribute savings fairly among residents.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
                >
                  Get started free <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/calculator"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-stone-800 ring-1 ring-inset ring-stone-300 transition hover:bg-stone-50"
                >
                  Try the calculator
                </Link>
                <Link
                  to="/planner"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-emerald-800 ring-1 ring-inset ring-emerald-200 transition hover:bg-emerald-50"
                >
                  Open rooftop planner <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-stone-600">
                {['Free to use', 'No installation needed', 'Built for Indian apartments'].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative">
              <div className="absolute -inset-6 rounded-3xl bg-gradient-to-br from-emerald-100 via-transparent to-amber-50" aria-hidden />
              <Card className="relative p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-stone-500">Estimated capacity</p>
                    <p className="text-3xl font-extrabold text-stone-900">71.5 kW</p>
                  </div>
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                    <Sun className="h-6 w-6" />
                  </div>
                </div>
                <div className="mt-6 grid grid-cols-2 gap-4 text-sm">
                  <div className="rounded-xl bg-stone-50 p-4">
                    <p className="text-stone-500">130 panels × 550 W</p>
                    <p className="mt-1 text-lg font-bold text-stone-900">On 300 m² usable roof</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-4">
                    <p className="text-stone-500">Monthly generation</p>
                    <p className="mt-1 text-lg font-bold text-stone-900">~8,200 kWh</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-4">
                    <p className="text-stone-500">Installation estimate</p>
                    <p className="mt-1 text-lg font-bold text-emerald-700">₹42.9 L</p>
                  </div>
                  <div className="rounded-xl bg-stone-50 p-4">
                    <p className="text-stone-500">Est. annual savings</p>
                    <p className="mt-1 text-lg font-bold text-emerald-700">₹10.1 L</p>
                  </div>
                </div>
                <p className="mt-5 text-xs text-stone-400">
                  Illustrative estimate for a 100-flat community. A professional site survey is required for actual figures.
                </p>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="bg-stone-50 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-stone-900">Everything a solar community needs</h2>
            <p className="mt-3 text-lg text-stone-600">
              From first estimate to monthly savings — tools built for admins and residents of shared solar projects.
            </p>
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <Card key={f.title} className="p-6 transition hover:shadow-md">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold text-stone-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{f.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-stone-900">How SolarShare works</h2>
            <p className="mt-3 text-lg text-stone-600">Three steps from curiosity to a running shared solar community.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="relative rounded-2xl border border-stone-200 bg-stone-50 p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-600 text-base font-bold text-white">
                  {s.n}
                </span>
                <h3 className="mt-4 font-semibold text-stone-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-emerald-700 py-16">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold tracking-tight text-white">Ready to share your rooftop's potential?</h2>
          <p className="mx-auto mt-3 max-w-2xl text-lg text-emerald-100">
            Create a free account as an apartment admin or resident and explore SolarShare with a fully loaded demo community.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
            >
              Create account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-6 py-3 text-sm font-semibold text-white ring-1 ring-inset ring-emerald-500 transition hover:bg-emerald-900"
            >
              Sign in
            </Link>
          </div>
          <p className="mt-6 flex flex-wrap items-center justify-center gap-2 text-sm text-emerald-200">
            <Users className="h-4 w-4" /> Demo community included: Green Residency, Bengaluru — 100 flats
          </p>
        </div>
      </section>
    </div>
  );
}
