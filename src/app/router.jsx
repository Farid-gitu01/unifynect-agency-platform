import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate, useLocation } from 'react-router-dom';
import { useAgency } from '../context/AgencyContext.jsx';
import { AdminLayout } from '../layouts/AdminLayout.jsx';
import { ClientLayout } from '../layouts/ClientLayout.jsx';

const LoginPage = lazy(() =>
  import('../pages/auth/LoginPage.jsx').then((m) => ({ default: m.LoginPage }))
);
const DashboardPage = lazy(() =>
  import('../pages/dashboard/DashboardPage.jsx').then((m) => ({ default: m.DashboardPage }))
);
const ClientsPage = lazy(() =>
  import('../pages/clients/ClientsPage.jsx').then((m) => ({ default: m.ClientsPage }))
);
const LeadsPage = lazy(() =>
  import('../pages/leads/LeadsPage.jsx').then((m) => ({ default: m.LeadsPage }))
);
const ProjectsPage = lazy(() =>
  import('../pages/projects/ProjectsPage.jsx').then((m) => ({ default: m.ProjectsPage }))
);
const TasksPage = lazy(() =>
  import('../pages/tasks/TasksPage.jsx').then((m) => ({ default: m.TasksPage }))
);
const ClientPortalPage = lazy(() =>
  import('../pages/client-portal/ClientPortalPage.jsx').then((m) => ({
    default: m.ClientPortalPage,
  }))
);
const ProposalsPage = lazy(() =>
  import('../pages/proposals/ProposalsPage.jsx').then((m) => ({ default: m.ProposalsPage }))
);
const ContractsPage = lazy(() =>
  import('../pages/contracts/ContractsPage.jsx').then((m) => ({ default: m.ContractsPage }))
);
const InvoicesPage = lazy(() =>
  import('../pages/invoices/InvoicesPage.jsx').then((m) => ({ default: m.InvoicesPage }))
);
const PaymentsPage = lazy(() =>
  import('../pages/payments/PaymentsPage.jsx').then((m) => ({ default: m.PaymentsPage }))
);
const FilesPage = lazy(() =>
  import('../pages/files/FilesPage.jsx').then((m) => ({ default: m.FilesPage }))
);
const CommunicationPage = lazy(() =>
  import('../pages/communication/CommunicationPage.jsx').then((m) => ({
    default: m.CommunicationPage,
  }))
);
const CalendarPage = lazy(() =>
  import('../pages/calendar/CalendarPage.jsx').then((m) => ({ default: m.CalendarPage }))
);
const ExpensesPage = lazy(() =>
  import('../pages/expenses/ExpensesPage.jsx').then((m) => ({ default: m.ExpensesPage }))
);
const PortfolioPage = lazy(() =>
  import('../pages/portfolio/PortfolioPage.jsx').then((m) => ({ default: m.PortfolioPage }))
);
const SettingsPage = lazy(() =>
  import('../pages/settings/SettingsPage.jsx').then((m) => ({ default: m.SettingsPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[40vh] flex items-center justify-center text-xs font-mono text-[#9CA3AF]">
      Loading module...
    </div>
  );
}

function withSuspense(element) {
  return <Suspense fallback={<RouteLoadingFallback />}>{element}</Suspense>;
}

function AuthLoadingScreen() {
  return (
    <div className="min-h-screen bg-[#080B0A] text-[#9CA3AF] flex items-center justify-center text-sm font-mono">
      Verifying Unifynect session...
    </div>
  );
}

function RequireAuth({ children, allowClient = false }) {
  const { user, authChecked } = useAgency();
  const location = useLocation();

  if (!authChecked) {
    return <AuthLoadingScreen />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!allowClient && user.role === 'Client') {
    return <Navigate to="/client-portal" replace />;
  }

  return children;
}

export const router = createBrowserRouter([
  {
    path: '/login',
    element: withSuspense(<LoginPage />),
  },
  {
    path: '/',
    element: (
      <RequireAuth>
        <AdminLayout />
      </RequireAuth>
    ),
    children: [
      { index: true, element: withSuspense(<DashboardPage />) },
      { path: 'clients', element: withSuspense(<ClientsPage />) },
      { path: 'leads', element: withSuspense(<LeadsPage />) },
      { path: 'projects', element: withSuspense(<ProjectsPage />) },
      { path: 'tasks', element: withSuspense(<TasksPage />) },
      { path: 'proposals', element: withSuspense(<ProposalsPage />) },
      { path: 'contracts', element: withSuspense(<ContractsPage />) },
      { path: 'invoices', element: withSuspense(<InvoicesPage />) },
      { path: 'payments', element: withSuspense(<PaymentsPage />) },
      { path: 'files', element: withSuspense(<FilesPage />) },
      { path: 'communication', element: withSuspense(<CommunicationPage />) },
      { path: 'calendar', element: withSuspense(<CalendarPage />) },
      { path: 'expenses', element: withSuspense(<ExpensesPage />) },
      { path: 'portfolio', element: withSuspense(<PortfolioPage />) },
      { path: 'settings', element: withSuspense(<SettingsPage />) },
    ],
  },
  {
    path: '/client-portal',
    element: (
      <RequireAuth allowClient>
        <ClientLayout />
      </RequireAuth>
    ),
    children: [{ index: true, element: withSuspense(<ClientPortalPage />) }],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
