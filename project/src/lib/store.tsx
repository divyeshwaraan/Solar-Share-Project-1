import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppState, User } from './types';
import { loadState, saveState, loadSession, saveSession, uid, generateJoiningCode } from './storage';

interface AuthResult {
  ok: boolean;
  error?: string;
}

interface StoreContextValue {
  state: AppState;
  user: User | null;
  login: (email: string, password: string) => AuthResult;
  register: (data: { name: string; email: string; password: string; role: 'admin' | 'resident'; flatNumber: string; monthlyConsumption: number }) => AuthResult;
  logout: () => void;
  updateProfile: (data: { name: string; flatNumber: string; monthlyConsumption: number; password?: string }) => AuthResult;
  registerApartment: (data: { name: string; location: string; flats: number; description: string }) => AuthResult;
  joinApartment: (code: string, flatNumber: string) => AuthResult;
  updateState: (fn: (s: AppState) => AppState) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const emailExists = (s: AppState, email: string): boolean =>
  s.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase());

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AppState>(loadState);
  const [userId, setUserId] = useState<string | null>(loadSession);

  useEffect(() => {
    saveState(state);
  }, [state]);

  const user = useMemo(() => state.users.find((u) => u.id === userId) ?? null, [state.users, userId]);

  const login = (email: string, password: string): AuthResult => {
    const found = state.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!found) return { ok: false, error: 'No account found with this email address.' };
    if (found.password !== password) return { ok: false, error: 'Incorrect password. Please try again.' };
    setUserId(found.id);
    saveSession(found.id);
    return { ok: true };
  };

  const register: StoreContextValue['register'] = (data) => {
    if (!data.name.trim()) return { ok: false, error: 'Please enter your full name.' };
    if (!/^\S+@\S+\.\S+$/.test(data.email)) return { ok: false, error: 'Please enter a valid email address.' };
    if (emailExists(state, data.email)) return { ok: false, error: 'An account with this email already exists.' };
    if (data.password.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
    if (data.role === 'resident' && !data.flatNumber.trim()) return { ok: false, error: 'Please enter your flat number.' };
    if (data.role === 'resident' && (data.monthlyConsumption <= 0 || Number.isNaN(data.monthlyConsumption)))
      return { ok: false, error: 'Please enter a valid monthly electricity usage.' };

    const newUser: User = {
      id: uid(),
      name: data.name.trim(),
      email: data.email.trim().toLowerCase(),
      password: data.password,
      role: data.role,
      apartmentId: null,
      flatNumber: data.flatNumber.trim(),
      monthlyConsumption: data.role === 'admin' ? 0 : data.monthlyConsumption,
      createdAt: new Date().toISOString(),
    };
    setState((s) => ({ ...s, users: [...s.users, newUser] }));
    setUserId(newUser.id);
    saveSession(newUser.id);
    return { ok: true };
  };

  const logout = () => {
    setUserId(null);
    saveSession(null);
  };

  const updateProfile: StoreContextValue['updateProfile'] = (data) => {
    if (!user) return { ok: false, error: 'Not signed in.' };
    if (!data.name.trim()) return { ok: false, error: 'Name cannot be empty.' };
    if (data.password && data.password.length < 8) return { ok: false, error: 'New password must be at least 8 characters.' };
    setState((s) => ({
      ...s,
      users: s.users.map((u) =>
        u.id === user.id
          ? { ...u, name: data.name.trim(), flatNumber: data.flatNumber.trim(), monthlyConsumption: data.monthlyConsumption, password: data.password ? data.password : u.password }
          : u,
      ),
    }));
    return { ok: true };
  };

  const registerApartment: StoreContextValue['registerApartment'] = (data) => {
    if (!user) return { ok: false, error: 'Not signed in.' };
    if (user.apartmentId) return { ok: false, error: 'You are already part of an apartment community.' };
    if (!data.name.trim()) return { ok: false, error: 'Please enter the apartment name.' };
    if (!data.location.trim()) return { ok: false, error: 'Please enter the location.' };
    if (data.flats < 2 || Number.isNaN(data.flats)) return { ok: false, error: 'Number of flats must be at least 2.' };
    if (state.apartments.some((a) => a.name.toLowerCase() === data.name.trim().toLowerCase()))
      return { ok: false, error: 'An apartment with this name is already registered.' };

    const apartment = {
      id: uid(),
      name: data.name.trim(),
      location: data.location.trim(),
      flats: data.flats,
      joiningCode: generateJoiningCode(),
      adminId: user.id,
      description: data.description.trim(),
      createdAt: new Date().toISOString(),
    };
    setState((s) => ({
      ...s,
      apartments: [...s.apartments, apartment],
      users: s.users.map((u) => (u.id === user.id ? { ...u, role: 'admin', apartmentId: apartment.id } : u)),
    }));
    return { ok: true };
  };

  const joinApartment: StoreContextValue['joinApartment'] = (code, flatNumber) => {
    if (!user) return { ok: false, error: 'Not signed in.' };
    if (user.apartmentId) return { ok: false, error: 'You are already part of an apartment community.' };
    if (!flatNumber.trim()) return { ok: false, error: 'Please enter your flat number.' };
    const apartment = state.apartments.find((a) => a.joiningCode.toUpperCase() === code.trim().toUpperCase());
    if (!apartment) return { ok: false, error: 'No apartment found with this joining code. Please check with your admin.' };

    if (state.joinRequests.some((r) => r.userId === user.id && r.status === 'pending' && r.apartmentId === apartment.id))
      return { ok: false, error: 'You already have a pending request for this apartment.' };

    const request = {
      id: uid(),
      apartmentId: apartment.id,
      userId: user.id,
      userName: user.name,
      email: user.email,
      flatNumber: flatNumber.trim(),
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
    };
    setState((s) => ({ ...s, joinRequests: [...s.joinRequests, request] }));
    return { ok: true };
  };

  const updateState = (fn: (s: AppState) => AppState) => setState(fn);

  return (
    <StoreContext.Provider
      value={{ state, user, login, register, logout, updateProfile, registerApartment, joinApartment, updateState }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export const useStore = (): StoreContextValue => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
};

export const useApartmentData = () => {
  const { state, user } = useStore();
  const apartment = state.apartments.find((a) => a.id === user?.apartmentId) ?? null;
  const project = state.projects.find((p) => p.apartmentId === apartment?.id) ?? null;
  const members = state.users.filter((u) => u.apartmentId === apartment?.id);
  const pendingRequests = state.joinRequests.filter((r) => r.apartmentId === apartment?.id && r.status === 'pending');
  return { apartment, project, members, pendingRequests };
};
