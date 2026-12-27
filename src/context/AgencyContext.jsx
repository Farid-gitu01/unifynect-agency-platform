import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/auth.service.js';
import { settingsService } from '../services/settings.service.js';

const PUBLIC_SITE_URL =
  import.meta.env.VITE_PUBLIC_SITE_URL || 'https://unifynect.vercel.app/';

const AgencyContext = createContext(null);

export function AgencyProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [settings, setSettings] = useState(null);
  const [users, setUsers] = useState([]);
  const [activePortalClientId, setActivePortalClientId] = useState('');
  const [dataVersion, setDataVersion] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [notifications, setNotifications] = useState([]);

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

  const loadSession = useCallback(async () => {
    try {
      const currentUser = await authService.getMe();
      setUser(currentUser);
      if (currentUser.clientId) {
        setActivePortalClientId(currentUser.clientId);
      }
    } catch {
      setUser(null);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null);
      setSettings(null);
      setUsers([]);
      setNotifications([]);
      notify('Session expired. Please sign in again.', 'info');
    };
    window.addEventListener('unifynect:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('unifynect:unauthorized', handleUnauthorized);
  }, [notify]);

  const loadWorkspaceMeta = useCallback(async () => {
    if (!user) return;
    try {
      const [loadedSettings, loadedNotifications] = await Promise.all([
        settingsService.getSettings(),
        settingsService.listNotifications(),
      ]);
      setSettings(loadedSettings);
      setNotifications(loadedNotifications);

      if (user.role === 'Admin') {
        const allUsers = await settingsService.listUsers();
        setUsers(allUsers);
      } else if (user.role !== 'Client') {
        const team = await settingsService.listTeamDirectory();
        setUsers(team);
      }
    } catch {
      // Non-fatal metadata load
    }
  }, [user]);

  useEffect(() => {
    loadWorkspaceMeta();
  }, [loadWorkspaceMeta, dataVersion]);

  const login = useCallback(
    async (credentials) => {
      const loggedIn = await authService.login(credentials);
      setUser(loggedIn);
      if (loggedIn.clientId) {
        setActivePortalClientId(loggedIn.clientId);
      }
      setDataVersion((v) => v + 1);
      notify(`Welcome back, ${loggedIn.name}.`);
      return loggedIn;
    },
    [notify]
  );

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch (err) {
      notify(
        err?.message || 'Unable to sign out right now. Your session may still be active.',
        'error'
      );
      throw err;
    }
    setUser(null);
    setSettings(null);
    setUsers([]);
    setNotifications([]);
    setActivePortalClientId('');
    window.location.replace(PUBLIC_SITE_URL);
  }, [notify]);

  const markAllNotificationsRead = useCallback(async () => {
    await settingsService.markNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
  }, []);

  const bumpDataVersion = useCallback(() => {
    setDataVersion((v) => v + 1);
  }, []);

  const refreshUser = useCallback(async () => {
    const fresh = await authService.getMe();
    setUser(fresh);
    setDataVersion((v) => v + 1);
  }, []);

  const activeRole = user?.role || null;

  return (
    <AgencyContext.Provider
      value={{
        user,
        authChecked,
        login,
        logout,
        refreshUser,
        settings,
        users,
        activeRole,
        activeUser: user,
        activePortalClientId,
        setActivePortalClientId,
        dataVersion,
        bumpDataVersion,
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
