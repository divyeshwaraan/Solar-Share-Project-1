export type Role = 'admin' | 'resident';

export interface User {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
  apartmentId: string | null;
  flatNumber: string;
  monthlyConsumption: number;
  createdAt: string;
}

export interface Apartment {
  id: string;
  name: string;
  location: string;
  flats: number;
  joiningCode: string;
  adminId: string;
  description: string;
  createdAt: string;
}

export interface SolarProject {
  apartmentId: string;
  rooftopArea: number;
  usableArea: number;
  panelWattage: number;
  recommendedPanelCount?: number;
  costPerKw: number;
  status: 'planned' | 'survey' | 'installed';
  installedKw: number;
  createdAt: string;
  surveyNote?: string;
}

export type AllocationMethod = 'equal' | 'consumption' | 'contribution' | 'hybrid';

export interface AllocationRun {
  id: string;
  apartmentId: string;
  month: string;
  method: AllocationMethod;
  totalSavings: number;
  maintenanceReserve: number;
  createdAt: string;
  shares: AllocationShare[];
}

export interface AllocationShare {
  userId: string;
  userName: string;
  flatNumber: string;
  weight: number;
  amount: number;
}

export interface WalletTransaction {
  id: string;
  userId: string;
  date: string;
  type: 'contribution' | 'benefit' | 'maintenance' | 'adjustment';
  description: string;
  amount: number;
}

export type ProposalStatus = 'open' | 'passed' | 'rejected';

export interface Proposal {
  id: string;
  apartmentId: string;
  title: string;
  description: string;
  createdBy: string;
  createdAt: string;
  closesAt: string;
  status: ProposalStatus;
  votes: Record<string, boolean>;
}

export interface JoinRequest {
  id: string;
  apartmentId: string;
  userId: string;
  userName: string;
  email: string;
  flatNumber: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface AppState {
  users: User[];
  apartments: Apartment[];
  projects: SolarProject[];
  allocations: AllocationRun[];
  transactions: WalletTransaction[];
  proposals: Proposal[];
  joinRequests: JoinRequest[];
}
