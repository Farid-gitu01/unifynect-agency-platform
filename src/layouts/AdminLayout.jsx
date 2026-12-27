import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  Settings as SettingsIcon,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ALL_NAV_ITEMS, NAV_GROUPS } from '../constants/navigation.js';
import { useAgency } from '../context/AgencyContext.jsx';
import { UnifynectLogo } from '../components/ui/UnifynectLogo.jsx';

export function AdminLayout() {
  const {
    activeRole,
    activeUser,
    logout,
    notifications,
    markAllNotificationsRead,
    settings,
  } = useAgency();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const searchRef = useRef(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false);
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentNav = useMemo(
    () => ALL_NAV_ITEMS.find((item) => item.path === location.pathname) || ALL_NAV_ITEMS[0],
    [location.pathname]
  );

  const unreadCount = notifications.filter((n) => n.unread).length;

  const filteredNavSuggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_NAV_ITEMS.filter(
      (item) =>
        item.roles.includes(activeRole) &&
        (item.label.toLowerCase().includes(q) || item.group.toLowerCase().includes(q))
    );
  }, [searchQuery, activeRole]);

  const isRouteAllowed = currentNav?.roles?.includes(activeRole);

  const handleLogout = async () => {
    setProfileOpen(false);
    try {
      await logout();
    } catch {
      // Error notification already shown by AgencyContext; keep user on current view
    }
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 border-b border-white/[0.08] flex items-center justify-between shrink-0">
        <NavLink to="/" className="focus:outline-none">
          <UnifynectLogo showWordmark={!collapsed || isMobile} compact />
        </NavLink>
        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white hover:border-[#A3FF12] transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-lg bg-[#080B0A] border border-white/10 text-[#9CA3AF] hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Agency Sidebar">
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter((item) => item.roles.includes(activeRole));
          if (!visibleItems.length) return null;

          return (
            <div key={group.group}>
              {(!collapsed || isMobile) && (
                <div className="px-3 mb-2 text-[10px] font-mono uppercase tracking-[0.16em] text-[#9CA3AF]/70">
                  {group.group}
                </div>
              )}
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.path}
                      to={item.path}
                      end={item.path === '/'}
                      title={collapsed && !isMobile ? item.label : undefined}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-[#A3FF12]/12 text-[#A3FF12] border border-[#A3FF12]/30'
                            : 'text-[#9CA3AF] hover:text-white hover:bg-white/[0.04] border border-transparent'
                        } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="p-3 border-t border-white/[0.08] shrink-0">
        <div
          className={`flex items-center gap-3 p-2 rounded-xl bg-[#080B0A] border border-white/[0.08] ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
        >
          <div className="w-8 h-8 rounded-lg bg-[#A3FF12]/15 border border-[#A3FF12]/40 text-[#A3FF12] font-display font-bold text-xs flex items-center justify-center shrink-0">
            {activeUser?.avatarInitials || 'UN'}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">{activeUser?.name}</div>
              <div className="text-[11px] font-mono text-[#72D92A] truncate">{activeRole}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#080B0A] text-white flex">
      <aside
        className={`hidden lg:flex flex-col bg-[#151A17] border-r border-white/[0.08] shrink-0 sticky top-0 h-screen transition-all duration-200 no-print ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-[#080B0A]/80 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#151A17] border-r border-white/[0.1] h-full z-10">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#080B0A]/90 backdrop-blur-md border-b border-white/[0.08] px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-lg bg-[#151A17] border border-white/10 text-white hover:border-[#A3FF12] cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="min-w-0">
              <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono text-[#9CA3AF]">
                <span>{settings?.agencyName || 'UNIFYNECT'}</span>
                <span>/</span>
                <span>{currentNav.group}</span>
                <span>/</span>
                <span className="text-[#A3FF12]">{currentNav.label}</span>
              </div>
              <div className="font-display text-sm sm:text-base font-bold text-white truncate sm:hidden">
                {currentNav.label}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <div ref={searchRef} className="relative hidden md:block w-60 lg:w-72">
              <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Jump to module (e.g. Invoices)..."
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[#151A17] border border-white/10 text-xs text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#A3FF12]"
              />
              {searchOpen && filteredNavSuggestions.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-[#151A17] border border-white/12 shadow-2xl overflow-hidden z-40">
                  {filteredNavSuggestions.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setSearchQuery('');
                          setSearchOpen(false);
                        }}
                        className="w-full px-3.5 py-2.5 flex items-center gap-2.5 text-left text-xs text-white hover:bg-white/[0.05] cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 text-[#A3FF12]" />
                        <span className="font-medium">{item.label}</span>
                        <span className="ml-auto text-[10px] font-mono text-[#9CA3AF]">
                          {item.group}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div ref={notifRef} className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Toggle notifications"
                className="relative p-2 rounded-lg bg-[#151A17] border border-white/10 text-[#9CA3AF] hover:text-white hover:border-[#A3FF12] transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#A3FF12] text-[#080B0A] text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-[#151A17] border border-white/12 shadow-2xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-white/[0.08] flex items-center justify-between">
                    <span className="text-xs font-display font-bold text-white">Notifications</span>
                    <button
                      type="button"
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-[#A3FF12] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="divide-y divide-white/[0.06] max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-xs text-[#9CA3AF]">No notifications.</div>
                    ) : (
                      notifications.map((ntf) => (
                        <button
                          key={ntf.id}
                          type="button"
                          onClick={() => {
                            navigate(ntf.path || '/');
                            setNotifOpen(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-white">{ntf.title}</span>
                            {ntf.unread && <span className="w-2 h-2 rounded-full bg-[#A3FF12]" />}
                          </div>
                          <p className="text-[11px] text-[#9CA3AF] mt-0.5 leading-snug">{ntf.detail}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-lg bg-[#151A17] border border-white/10 hover:border-[#A3FF12] transition-colors cursor-pointer"
              >
                <span className="w-6 h-6 rounded bg-[#A3FF12] text-[#080B0A] font-display font-bold text-[11px] flex items-center justify-center">
                  {activeUser?.avatarInitials || 'UN'}
                </span>
                <span className="hidden sm:inline text-xs font-medium text-white">
                  {activeRole}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl bg-[#151A17] border border-white/12 shadow-2xl overflow-hidden z-40">
                  <div className="px-4 py-3 border-b border-white/[0.08]">
                    <div className="text-xs font-semibold text-white">{activeUser?.name}</div>
                    <div className="text-[11px] text-[#9CA3AF] truncate">{activeUser?.email}</div>
                    <div className="text-[10px] font-mono text-[#A3FF12] mt-1">
                      ROLE: {activeRole}
                    </div>
                  </div>
                  <div className="p-1.5 space-y-1">
                    {['Admin', 'Manager'].includes(activeRole) && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/client-portal');
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs text-[#9CA3AF] hover:bg-white/[0.04] hover:text-white flex items-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-[#A3FF12]" />
                        <span>Open Client Portal</span>
                      </button>
                    )}
                    {activeRole === 'Admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          navigate('/settings');
                        }}
                        className="w-full px-3 py-2 rounded-lg text-left text-xs text-[#9CA3AF] hover:bg-white/[0.04] hover:text-white flex items-center gap-2 cursor-pointer"
                      >
                        <SettingsIcon className="w-3.5 h-3.5" />
                        <span>Settings &amp; Users</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full px-3 py-2 rounded-lg text-left text-xs text-rose-300 hover:bg-rose-500/10 flex items-center gap-2 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {isRouteAllowed ? (
            <Outlet />
          ) : (
            <div className="rounded-2xl bg-[#151A17] border border-amber-500/30 p-8 max-w-xl mx-auto mt-10 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="font-display text-xl font-bold text-white">Access Restricted</h2>
              <p className="text-sm text-[#9CA3AF]">
                Your account role (<strong>{activeRole}</strong>) does not have permission to access{' '}
                <strong>{currentNav.label}</strong>.
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-4 py-2 rounded-lg bg-[#A3FF12] text-[#080B0A] text-xs font-bold uppercase tracking-wider hover:brightness-110 cursor-pointer"
              >
                Return to Dashboard
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
