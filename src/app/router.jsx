import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout.jsx';
import { ClientLayout } from '../layouts/ClientLayout.jsx';
import { DashboardPage } from '../pages/dashboard/DashboardPage.jsx';
import { ClientsPage } from '../pages/clients/ClientsPage.jsx';
import { LeadsPage } from '../pages/leads/LeadsPage.jsx';
import { ProjectsPage } from '../pages/projects/ProjectsPage.jsx';
import { TasksPage } from '../pages/tasks/TasksPage.jsx';
import { ClientPortalPage } from '../pages/client-portal/ClientPortalPage.jsx';
import { ProposalsPage } from '../pages/proposals/ProposalsPage.jsx';
import { ContractsPage } from '../pages/contracts/ContractsPage.jsx';
import { InvoicesPage } from '../pages/invoices/InvoicesPage.jsx';
import { PaymentsPage } from '../pages/payments/PaymentsPage.jsx';
import { FilesPage } from '../pages/files/FilesPage.jsx';
import { CommunicationPage } from '../pages/communication/CommunicationPage.jsx';
import { CalendarPage } from '../pages/calendar/CalendarPage.jsx';
import { ExpensesPage } from '../pages/expenses/ExpensesPage.jsx';
import { PortfolioPage } from '../pages/portfolio/PortfolioPage.jsx';
import { SettingsPage } from '../pages/settings/SettingsPage.jsx';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AdminLayout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: 'clients', element: <ClientsPage /> },
      { path: 'leads', element: <LeadsPage /> },
      { path: 'projects', element: <ProjectsPage /> },
      { path: 'tasks', element: <TasksPage /> },
      { path: 'proposals', element: <ProposalsPage /> },
      { path: 'contracts', element: <ContractsPage /> },
      { path: 'invoices', element: <InvoicesPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'files', element: <FilesPage /> },
      { path: 'communication', element: <CommunicationPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: 'expenses', element: <ExpensesPage /> },
      { path: 'portfolio', element: <PortfolioPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '/client-portal',
    element: <ClientLayout />,
    children: [{ index: true, element: <ClientPortalPage /> }],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
