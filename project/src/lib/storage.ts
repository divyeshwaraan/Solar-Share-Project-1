import type { AppState, User, Apartment, Proposal, AllocationRun, WalletTransaction } from './types';

const KEY = 'solarshare-state-v1';
const SESSION_KEY = 'solarshare-session-v1';

export const currentMonthKey = (): string => new Date().toISOString().slice(0, 7);

export const monthsBack = (n: number): string[] => {
  const out: string[] = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
};

export const uid = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;

export const generateJoiningCode = (): string => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

const iso = (dayInMonth: number, monthsAgo = 0): string => {
  const now = new Date();
  const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, dayInMonth);
  return d.toISOString();
};

const RESIDENTS: Array<[string, string, number]> = [
  ['Priya Sharma', 'A-101', 320],
  ['Rahul Verma', 'A-204', 410],
  ['Anita Desai', 'B-102', 280],
  ['Vikram Iyer', 'B-305', 350],
  ['Sunita Rao', 'C-201', 240],
  ['Arjun Menon', 'C-404', 380],
  ['Deepak Nair', 'D-103', 290],
  ['Meera Pillai', 'D-306', 310],
];

const DEMO_ADMIN_EMAIL = 'admin@greenresidency.in';
const DEMO_ADMIN_PASSWORD = 'demo1234';
export const DEMO_CREDENTIALS = { admin: DEMO_ADMIN_EMAIL, resident: 'priya@example.com', password: DEMO_ADMIN_PASSWORD };

const monthFactor = (m: number): number => [0.85, 0.9, 1.0, 1.05, 1.1, 1.05, 0.95, 0.9, 0.95, 1.0, 0.95, 0.9][m];

const buildDemoState = (): AppState => {
  const now = new Date();
  const createdAt = iso(5, 8);

  const admin: User = {
    id: 'u-admin',
    name: 'Ramesh Kumar',
    email: DEMO_ADMIN_EMAIL,
    password: DEMO_ADMIN_PASSWORD,
    role: 'admin',
    apartmentId: 'apt-demo',
    flatNumber: 'A-001',
    monthlyConsumption: 450,
    createdAt,
  };

  const users: User[] = RESIDENTS.map(([name, flat, kwh], idx) => ({
    id: `u-res-${idx + 1}`,
    name,
    email: idx === 0 ? 'priya@example.com' : `${name.split(' ')[0].toLowerCase()}@example.com`,
    password: 'demo1234',
    role: 'resident',
    apartmentId: 'apt-demo',
    flatNumber: flat,
    monthlyConsumption: kwh,
    createdAt: iso(10, 7 - (idx % 6)),
  }));

  const apartments: Apartment[] = [
    {
      id: 'apt-demo',
      name: 'Green Residency',
      location: 'Whitefield, Bengaluru, Karnataka',
      flats: 100,
      joiningCode: 'GRN246',
      adminId: 'u-admin',
      description:
        'A 100-flat community in Whitefield exploring shared rooftop solar for common areas and resident benefit.',
      createdAt,
    },
  ];

  const proposals: Proposal[] = [
    {
      id: 'p-demo-1',
      apartmentId: 'apt-demo',
      title: 'Approve final site survey spend of ₹25,000',
      description:
        'Hire a certified engineer for a structural load assessment of the rooftop and a shading study before installation. Estimated cost ₹25,000 from the maintenance corpus.',
      createdBy: 'u-admin',
      createdAt: iso(12, 2),
      closesAt: iso(26, 2),
      status: 'passed',
      votes: { 'u-res-1': true, 'u-res-2': true, 'u-res-3': true, 'u-res-4': true, 'u-res-5': true, 'u-res-6': false, 'u-res-7': true, 'u-res-8': true },
    },
    {
      id: 'p-demo-2',
      apartmentId: 'apt-demo',
      title: 'Adopt hybrid benefit allocation method',
      description:
        'Split 60% of monthly solar savings equally among all participating flats and 40% in proportion to electricity consumption. Review after six months.',
      createdBy: 'u-admin',
      createdAt: iso(8, 1),
      closesAt: iso(22, 1),
      status: 'passed',
      votes: { 'u-res-1': true, 'u-res-2': true, 'u-res-3': false, 'u-res-4': true, 'u-res-5': true, 'u-res-6': true, 'u-res-7': false, 'u-res-8': true },
    },
    {
      id: 'p-demo-3',
      apartmentId: 'apt-demo',
      title: 'Increase maintenance reserve to 15%',
      description:
        'Set aside 15% of monthly savings for panel cleaning, inverter servicing and insurance instead of the current 10%.',
      createdBy: 'u-admin',
      createdAt: iso(3, 0),
      closesAt: iso(28, 0),
      status: 'open',
      votes: { 'u-res-1': true, 'u-res-3': false, 'u-res-5': true, 'u-res-6': true },
    },
  ];

  const monthlyKwh = Array.from({ length: 8 }, (_, i) => {
    const m = (now.getMonth() - (7 - i) + 12) % 12;
    return Math.round(39.5 * 4.8 * 0.8 * monthFactor(m) * 30);
  });

  const allocations: AllocationRun[] = monthsBack(6).map((month, i) => {
    const kwhThatMonth = monthlyKwh[i + 2];
    const gross = Math.round(kwhThatMonth * 8);
    const maintenance = Math.round(gross * 0.12);
    const net = gross - maintenance;
    const shares = users.map((u) => {
      const consumptionWeight = u.monthlyConsumption;
      const contributionWeight = 50000;
      const totalConsumption = users.reduce((s, x) => s + x.monthlyConsumption, 0);
      const totalContribution = contributionWeight * users.length;
      const weight = 0.5 / users.length + 0.25 * (consumptionWeight / totalConsumption) + 0.25 * (contributionWeight / totalContribution);
      return { userId: u.id, userName: u.name, flatNumber: u.flatNumber, weight, amount: Math.round(net * weight) };
    });
    return {
      id: `al-demo-${i}`,
      apartmentId: 'apt-demo',
      month,
      method: 'hybrid',
      totalSavings: gross,
      maintenanceReserve: maintenance,
      createdAt: iso(2, 5 - i),
      shares,
    };
  });

  const transactions = users.flatMap((u, ui) => {
    const contrib = -(15000 + (RESIDENTS[ui][1].charCodeAt(0) % 3) * 5000);
    const t: WalletTransaction[] = [
      { id: `t-${u.id}-c`, userId: u.id, date: iso(15, 7), type: 'contribution', description: 'Initial contribution to solar project fund', amount: contrib },
    ];
    allocations.slice(3).forEach((a, i) => {
      const share = a.shares.find((s) => s.userId === u.id);
      if (share) {
        t.push({ id: `t-${u.id}-b${i}`, userId: u.id, date: a.createdAt, type: 'benefit' as const, description: `Solar savings credited (${a.month}, hybrid method)`, amount: share.amount });
      }
    });
    if (ui % 3 === 0) {
      t.push({ id: `t-${u.id}-m`, userId: u.id, date: iso(20, 1), type: 'maintenance' as const, description: 'Panel cleaning charge adjustment', amount: -Math.round(300 + ui * 25) });
    }
    return t;
  });

  return {
    users,
    apartments,
    projects: [
      {
        apartmentId: 'apt-demo',
        rooftopArea: 500,
        usableArea: 300,
        panelWattage: 550,
        costPerKw: 60000,
        status: 'survey',
        installedKw: 0,
        createdAt,
      },
    ],
    allocations,
    transactions,
    proposals,
    joinRequests: [
      {
        id: 'jr-demo-1',
        apartmentId: 'apt-demo',
        userId: 'u-pending-1',
        userName: 'Kavitha Reddy',
        email: 'kavitha@example.com',
        flatNumber: 'B-110',
        status: 'pending',
        createdAt: iso(6, 0),
      },
    ],
  };
};

export const loadState = (): AppState => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as AppState;
  } catch {
    localStorage.removeItem(KEY);
  }
  const demo = buildDemoState();
  saveState(demo);
  return demo;
};

export const saveState = (s: AppState): void => {
  localStorage.setItem(KEY, JSON.stringify(s));
};

export const resetState = (): AppState => {
  localStorage.removeItem(KEY);
  const demo = buildDemoState();
  saveState(demo);
  return demo;
};

export const loadSession = (): string | null => localStorage.getItem(SESSION_KEY);
export const saveSession = (userId: string | null): void => {
  if (userId) localStorage.setItem(SESSION_KEY, userId);
  else localStorage.removeItem(SESSION_KEY);
};

export type { AllocationRun };
