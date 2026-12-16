import type { AppState, User, Apartment, Proposal, AllocationRun, WalletTransaction, SolarProject, JoinRequest, MaintenanceItem } from './types';
import { ASSUMPTIONS, calculateSolar } from './calculator';
import { createDefaultSolarPlan } from './solarPlanning';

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

const demoAdmin = (): User => ({
  id: 'u-admin',
  name: 'Ramesh Kumar',
  email: DEMO_ADMIN_EMAIL,
  password: DEMO_ADMIN_PASSWORD,
  role: 'admin',
  apartmentId: 'apt-demo',
  flatNumber: 'A-001',
  monthlyConsumption: 450,
  createdAt: iso(5, 8),
});

const demoPendingResident = (request: JoinRequest): User => ({
  id: request.userId,
  name: request.userName,
  email: request.email,
  password: DEMO_ADMIN_PASSWORD,
  role: 'resident',
  apartmentId: null,
  flatNumber: request.flatNumber,
  monthlyConsumption: 300,
  createdAt: request.createdAt,
});

const monthFactor = (m: number): number => [0.85, 0.9, 1.0, 1.05, 1.1, 1.05, 0.95, 0.9, 0.95, 1.0, 0.95, 0.9][m];

const buildDemoState = (): AppState => {
  const createdAt = iso(5, 8);

  const admin = demoAdmin();

  const residents: User[] = RESIDENTS.map(([name, flat, kwh], idx) => ({
    id: `u-res-${idx + 1}`,
    name,
    email: idx === 0 ? 'priya@example.com' : `${name.split(' ')[0].toLowerCase()}@example.com`,
    password: DEMO_ADMIN_PASSWORD,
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

  const pendingRequest: JoinRequest = {
    id: 'jr-demo-1',
    apartmentId: 'apt-demo',
    userId: 'u-pending-1',
    userName: 'Kavitha Reddy',
    email: 'kavitha@example.com',
    flatNumber: 'B-110',
    status: 'pending',
    createdAt: iso(6, 0),
  };
  const users: User[] = [admin, ...residents, demoPendingResident(pendingRequest)];

  const project: SolarProject = {
    apartmentId: 'apt-demo',
    rooftopArea: 500,
    usableArea: 160,
    panelWattage: 600,
    recommendedPanelCount: 50,
    costPerKw: 50000,
    status: 'survey',
    installedKw: 0,
    createdAt,
  };
  const baseSolarPlan = createDefaultSolarPlan(apartments[0], project, residents);
  const solarPlan = {
    ...baseSolarPlan,
    commonAreaDemandKwh: 1200,
    commonAreaSolarKwh: 1200,
    commonAreaCostInr: 900000,
    individualSolarCostInr: 600000,
    associationReserveInr: 500000,
    approvedCapitalContributionsInr: 700000,
    associationFinancingInr: 300000,
    pledgedInr: 250000,
    receivedInr: 450000,
    isConfigured: true,
  };
  const solarEstimate = calculateSolar(project);
  const demoContributions = new Map(residents.map((resident, index) => [
    resident.id,
    15000 + (RESIDENTS[index][1].charCodeAt(0) % 3) * 5000,
  ]));
  const totalConsumption = residents.reduce((sum, resident) => sum + resident.monthlyConsumption, 0) || 1;
  const totalContribution = residents.reduce((sum, resident) => sum + (demoContributions.get(resident.id) ?? 0), 0) || 1;
  const months = monthsBack(6);
  const monthlyKwh = months.map((month) => {
    const monthIndex = Number(month.slice(5)) - 1;
    return Math.round((solarEstimate?.monthlyGen ?? 0) * monthFactor(monthIndex));
  });

  const allocations: AllocationRun[] = months.map((month, i) => {
    const kwhThatMonth = monthlyKwh[i];
    const gross = Math.round(kwhThatMonth * ASSUMPTIONS.tariffPerKwh);
    const maintenance = Math.round(gross * 0.12);
    const net = gross - maintenance;
    const shares = residents.map((u) => {
      const consumptionWeight = u.monthlyConsumption / totalConsumption;
      const contributionWeight = (demoContributions.get(u.id) ?? 0) / totalContribution;
      const weight = 0.5 / residents.length + 0.25 * consumptionWeight + 0.25 * contributionWeight;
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

  const transactions = residents.flatMap((u, ui) => {
    const contrib = -(demoContributions.get(u.id) ?? 0);
    const t: WalletTransaction[] = [
      { id: `t-${u.id}-c`, userId: u.id, date: iso(15, 7), type: 'contribution', description: 'Initial contribution to solar project fund', amount: contrib },
    ];
    allocations.forEach((a, i) => {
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

  const maintenanceItems: MaintenanceItem[] = [
    {
      id: 'mt-demo-1', apartmentId: 'apt-demo', title: 'Quarterly panel cleaning',
      details: 'Clean the proposed array area and inspect visible cable routes.', category: 'cleaning', status: 'scheduled',
      dueDate: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10), createdBy: admin.id, createdAt: iso(5, 0),
    },
    {
      id: 'mt-demo-2', apartmentId: 'apt-demo', title: 'Inverter and isolator inspection',
      details: 'Review inspection checklist during the next professional site visit.', category: 'inspection', status: 'scheduled',
      dueDate: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10), createdBy: admin.id, createdAt: iso(5, 0),
    },
    {
      id: 'mt-demo-3', apartmentId: 'apt-demo', title: 'Water pump room cable check',
      details: 'Resident reported a loose conduit near the shared pump room.', category: 'repair', status: 'requested',
      dueDate: '', createdBy: 'u-res-2', createdAt: iso(14, 0),
    },
    {
      id: 'mt-demo-4', apartmentId: 'apt-demo', title: 'Monthly generation meter review',
      details: 'Record the monthly meter reading for the community report.', category: 'inspection', status: 'completed',
      dueDate: iso(12, 1).slice(0, 10), createdBy: admin.id, createdAt: iso(12, 1), completedAt: iso(12, 1), costInr: 0,
    },
  ];

  return {
    users,
    apartments,
    projects: [project],
    solarPlans: [solarPlan],
    maintenanceItems,
    allocations,
    transactions,
    proposals,
    joinRequests: [pendingRequest],
  };
};

const migrateDemoAccounts = (state: AppState): AppState => {
  const demoApartment = state.apartments.find((apartment) => apartment.id === 'apt-demo' && apartment.adminId === 'u-admin');
  if (!demoApartment) return state;

  let changed = false;
  let projects = state.projects;
  let allocations = state.allocations;
  let transactions = state.transactions;
  let solarPlans = state.solarPlans;
  let maintenanceItems = state.maintenanceItems;
  let users = state.users;
  const adminIndex = users.findIndex((user) => user.id === demoApartment.adminId);
  if (adminIndex < 0) {
    users = [...users, demoAdmin()];
    changed = true;
  } else if (users[adminIndex].role !== 'admin' || users[adminIndex].apartmentId !== demoApartment.id) {
    users = users.map((user) => user.id === demoApartment.adminId
      ? { ...user, role: 'admin', apartmentId: demoApartment.id }
      : user);
    changed = true;
  }

  for (const request of state.joinRequests) {
    if (request.apartmentId === demoApartment.id && request.status === 'pending' && !users.some((user) => user.id === request.userId)) {
      users = [...users, demoPendingResident(request)];
      changed = true;
    }
  }

  const previousSeedProject = projects.find((project) => project.apartmentId === demoApartment.id);
  const matchesPreviousSeed = previousSeedProject
    && previousSeedProject.rooftopArea === 500
    && previousSeedProject.usableArea === 300
    && previousSeedProject.panelWattage === 550
    && previousSeedProject.costPerKw === 60000
    && previousSeedProject.recommendedPanelCount === undefined;
  const matchesOutdatedDemoEstimate = previousSeedProject
    && previousSeedProject.rooftopArea === 500
    && previousSeedProject.usableArea === 160
    && previousSeedProject.panelWattage === 600
    && previousSeedProject.costPerKw === 50000
    && previousSeedProject.recommendedPanelCount === 69;
  const isPreviousSeedProject = (matchesPreviousSeed || matchesOutdatedDemoEstimate)
    && previousSeedProject?.status === 'survey'
    && previousSeedProject.installedKw === 0;

  if (isPreviousSeedProject) {
    const refreshedDemo = buildDemoState();
    const refreshedProject = refreshedDemo.projects[0];
    projects = projects.map((project) => project.apartmentId === demoApartment.id ? refreshedProject : project);

    const refreshedAllocations = new Map(refreshedDemo.allocations.map((allocation) => [allocation.id, allocation]));
    allocations = allocations.map((allocation) => refreshedAllocations.get(allocation.id) ?? allocation);
    for (const allocation of refreshedDemo.allocations) {
      if (!allocations.some((current) => current.id === allocation.id)) allocations = [...allocations, allocation];
    }

    const isSeedBenefit = (transaction: WalletTransaction) => /^t-u-res-\d+-b\d+$/.test(transaction.id);
    transactions = [
      ...transactions.filter((transaction) => !isSeedBenefit(transaction)),
      ...refreshedDemo.transactions.filter(isSeedBenefit),
    ];
    changed = true;
  }

  if (!solarPlans.some((plan) => plan.apartmentId === demoApartment.id) && isPreviousSeedProject) {
    solarPlans = [...solarPlans, buildDemoState().solarPlans[0]];
    changed = true;
  }
  if (maintenanceItems.length === 0 && isPreviousSeedProject) {
    maintenanceItems = buildDemoState().maintenanceItems;
    changed = true;
  }

  return changed ? { ...state, users, projects, allocations, transactions, solarPlans, maintenanceItems } : state;
};

export const loadState = (): AppState => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsedState = JSON.parse(raw) as AppState;
      const savedState: AppState = {
        ...parsedState,
        solarPlans: Array.isArray(parsedState.solarPlans) ? parsedState.solarPlans : [],
        maintenanceItems: Array.isArray(parsedState.maintenanceItems) ? parsedState.maintenanceItems : [],
      };
      const migratedState = migrateDemoAccounts(savedState);
      if (migratedState !== savedState) saveState(migratedState);
      return migratedState;
    }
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
