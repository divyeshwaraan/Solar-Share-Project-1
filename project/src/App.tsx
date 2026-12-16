import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { StoreProvider, useStore, useApartmentData } from '@/lib/store';
import { ToastProvider } from '@/components/Toast';
import AppLayout from '@/layouts/AppLayout';
import Protected from '@/components/Protected';
import Landing from '@/pages/Landing';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import Calculator from '@/pages/Calculator';
import { RegisterApartment, JoinApartment } from '@/pages/Apartment';
import { AdminDashboard } from '@/pages/AdminDashboard';
import { ResidentDashboard } from '@/pages/ResidentDashboard';
import { ManageResidents } from '@/pages/Residents';
import { Wallet, AdminWallets } from '@/pages/Wallet';
import Project from '@/pages/Project';
import Allocation from '@/pages/Allocation';
import Monitoring from '@/pages/Monitoring';
import Voting from '@/pages/Voting';
import Settings from '@/pages/Settings';
import RooftopPlanner from '@/pages/RooftopPlanner';
import CommunityPlan from '@/pages/CommunityPlan';
import Maintenance from '@/pages/Maintenance';

function HomeRoute() {
  const { user } = useStore();
  const { apartment } = useApartmentData();
  if (user && apartment) return <Navigate to={user.role === 'admin' ? '/admin' : '/resident'} replace />;
  if (user) return <Navigate to={user.role === 'admin' ? '/apartment/new' : '/join'} replace />;
  return <Landing />;
}

export default function App() {
  return (
    <StoreProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<HomeRoute />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/calculator" element={<Calculator />} />
              <Route path="/planner" element={<RooftopPlanner />} />
              <Route path="/solar-plan" element={<Protected><CommunityPlan /></Protected>} />
              <Route path="/maintenance" element={<Protected><Maintenance /></Protected>} />
              <Route path="/apartment/new" element={<Protected roles={['admin']} requireApartment={false}><RegisterApartment /></Protected>} />
              <Route path="/join" element={<Protected roles={['resident']} requireApartment={false}><JoinApartment /></Protected>} />
              <Route path="/admin" element={<Protected roles={['admin']}><AdminDashboard /></Protected>} />
              <Route path="/admin/residents" element={<Protected roles={['admin']}><ManageResidents /></Protected>} />
              <Route path="/admin/wallets" element={<Protected roles={['admin']}><AdminWallets /></Protected>} />
              <Route path="/resident" element={<Protected roles={['resident']}><ResidentDashboard /></Protected>} />
              <Route path="/project" element={<Protected><Project /></Protected>} />
              <Route path="/allocation" element={<Protected><Allocation /></Protected>} />
              <Route path="/wallet" element={<Protected roles={['resident']}><Wallet /></Protected>} />
              <Route path="/monitoring" element={<Protected><Monitoring /></Protected>} />
              <Route path="/voting" element={<Protected><Voting /></Protected>} />
              <Route path="/settings" element={<Protected requireApartment={false}><Settings /></Protected>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </StoreProvider>
  );
}
