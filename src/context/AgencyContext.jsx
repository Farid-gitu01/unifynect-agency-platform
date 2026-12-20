import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { settingsService } from '../services/settings.service.js';

const AgencyContext = createContext(null);

const INITIAL_NOTIFICATIONS = [
  {
    id: 'NTF-1',
    title: 'Invoice UNF-2026-006 Overdue',
    detail: 'FinEdge Advisory LLP milestone invoice is past due date (06 Dec).',
    time: '2h ago',
    unread: true,
    path: '/invoices',
  },
  {
    id: 'NTF-2',
    title: 'New Client Message',
    detail: 'Priya Nair replied on Kochi Spice Guild Staging Sign-off.',
    time: '5h ago',
    unread: true,
    path: '/communication',
  },
  {
    id: 'NTF-3',
    title: 'Upcoming Project Deadline',
    detail: 'Kochi Spice Guild Redesign launch scheduled for 26 Dec.',
    time: '1d ago',
    unread: false,
    path: '/calendar',
  },
];

export function AgencyProvider({ children }) {
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [activeRole, setActiveRole] = useState('Admin');
  const [activePortalClientId, setActivePortalClientId] = useState('CL-101');
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);

  const loadBootstrap = useCallback(async () => {
    const [loadedSettings, loadedUsers] = await Promise.all([
      settingsService.getSettings(),
      settingsService.listUsers(),
    ]);
    setSettings(loadedSettings);
    setUsers(loadedUsers);
  }, []);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap, dataVersion]);

  const notify = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const resetAllDemoData = useCallback(async () => {
    await settingsService.resetDemoData();
    setActiveRole('Admin');
    setActivePortalClientId('CL-101');
    setNotifications(INITIAL_NOTIFICATIONS);
    setDataVersion((v) => v + 1);
    notify('All demo records restored to initial Unifynect seed state.');
  }, [notify]);

  const activeUser =
    users.find((u) => u.role === activeRole) ||
    users.find((u) => u.id === settings?.activeProfileUserId) ||
    users[0] || {
      id: 'USR-01',
      name: 'Farid Shaikh',
      email: 'farid@unifynect.in',
      role: activeRole,
      avatarInitials: 'FS',
    };

  return (
    <AgencyContext.Provider
      value={{
        settings,
        users,
        activeRole,
        setActiveRole,
        activeUser,
        activePortalClientId,
        setActivePortalClientId,
        dataVersion,
        bumpDataVersion,
        resetAllDemoData,
        toasts,
        notify,
        dismissToast,
        notifications,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AgencyContext.Provider>
  );
}

export function useAgency() {
  const ctx = useContext(AgencyContext);
  if (!ctx) throw new Error('useAgency must be used inside AgencyProvider');
  return ctx;
}
