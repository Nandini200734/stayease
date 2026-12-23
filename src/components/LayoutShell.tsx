import React, { useState } from 'react';
import {
  LayoutDashboard,
  BedDouble,
  CalendarCheck,
  Users,
  Sparkles,
  Bell,
  SearchCheck,
  UserCog,
  ClipboardCheck,
  CreditCard,
  BarChart3,
  Settings,
  LogOut,
  Star,
  UserCircle,
  Menu,
  X,
  LogIn,
  CheckCheck,
  DoorOpen,
} from 'lucide-react';
import { useStayEase } from '../context/StayEaseContext';
import type { AppView, UserRole } from '../types/stayease';

interface NavItem {
  id: AppView;
  label: string;
  icon: React.ReactNode;
}

function getNavForRole(role: UserRole): NavItem[] {
  if (role === 'admin') {
    return [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'rooms', label: 'Room Management', icon: <BedDouble className="w-4 h-4" /> },
      { id: 'bookings', label: 'Bookings', icon: <CalendarCheck className="w-4 h-4" /> },
      { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
      { id: 'comfort-analytics', label: 'Comfort Zone Analytics', icon: <Sparkles className="w-4 h-4" /> },
      { id: 'silent-service', label: 'SilentService', icon: <Bell className="w-4 h-4" /> },
      { id: 'lost-found', label: 'Lost & Found', icon: <SearchCheck className="w-4 h-4" /> },
      { id: 'staff', label: 'Staff Management', icon: <UserCog className="w-4 h-4" /> },
      { id: 'housekeeping', label: 'Housekeeping', icon: <ClipboardCheck className="w-4 h-4" /> },
      { id: 'billing', label: 'Billing & Payments', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" /> },
      { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" /> },
    ];
  }
  if (role === 'receptionist') {
    return [
      { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'bookings', label: 'Bookings', icon: <CalendarCheck className="w-4 h-4" /> },
      { id: 'checkin', label: 'Check-in', icon: <LogIn className="w-4 h-4" /> },
      { id: 'checkout', label: 'Checkout', icon: <DoorOpen className="w-4 h-4" /> },
      { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
      { id: 'rooms', label: 'Room Availability', icon: <BedDouble className="w-4 h-4" /> },
      { id: 'silent-service', label: 'Service Requests', icon: <Bell className="w-4 h-4" /> },
      { id: 'billing', label: 'Billing', icon: <CreditCard className="w-4 h-4" /> },
      { id: 'lost-found', label: 'Lost & Found', icon: <SearchCheck className="w-4 h-4" /> },
    ];
  }
  if (role === 'staff') {
    return [
      { id: 'dashboard', label: 'Staff Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
      { id: 'silent-service', label: 'SilentService Requests', icon: <Bell className="w-4 h-4" /> },
      { id: 'housekeeping', label: 'Housekeeping', icon: <ClipboardCheck className="w-4 h-4" /> },
      { id: 'lost-found', label: 'Lost & Found Log', icon: <SearchCheck className="w-4 h-4" /> },
      { id: 'profile', label: 'Profile', icon: <UserCircle className="w-4 h-4" /> },
    ];
  }
  return [
    { id: 'dashboard', label: 'My Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'rooms', label: 'Browse Rooms', icon: <BedDouble className="w-4 h-4" /> },
    { id: 'bookings', label: 'My Bookings', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'comfort-zone', label: 'Comfort Zone', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'silent-service', label: 'SilentService', icon: <Bell className="w-4 h-4" /> },
    { id: 'lost-found', label: 'Lost & Found', icon: <SearchCheck className="w-4 h-4" /> },
    { id: 'reviews', label: 'My Reviews', icon: <Star className="w-4 h-4" /> },
    { id: 'profile', label: 'My Profile', icon: <UserCircle className="w-4 h-4" /> },
  ];
}

const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Administrator',
  receptionist: 'Receptionist',
  staff: 'Hotel Staff',
  customer: 'Customer',
};

export const LayoutShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    currentUser,
    activeView,
    setActiveView,
    logout,
    mode,
    enterDemoRole,
    state,
    markNotificationRead,
    markAllNotificationsRead,
  } = useStayEase();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  if (!currentUser) return null;
  const navItems = getNavForRole(currentUser.role);
  const visibleNotifs = state.notifications.filter(
    (n) =>
      n.recipientRole === 'all' ||
      n.recipientRole === currentUser.role ||
      n.recipientUserId === currentUser.id
  );
  const unreadCount = visibleNotifs.filter((n) => !n.read).length;

  const activeLabel = navItems.find((i) => i.id === activeView)?.label || 'Dashboard';

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B1F3A] text-white">
      <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
        <div>
          <span className="font-display text-xl font-bold tracking-tight text-white">StayEase</span>
          <p className="text-[11px] text-[#ECDBA8]/90 mt-0.5">Your Comfort, Our Priority</p>
        </div>
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-slate-300 hover:text-white cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5" aria-label="Primary navigation">
        {navItems.map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setSidebarOpen(false);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#0D9488] text-white'
                  : 'text-slate-200/85 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="shrink-0 opacity-90">{item.icon}</span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-white/10 space-y-3">
        {mode === 'demo' && (
          <div>
            <label htmlFor="role-switcher" className="block text-[11px] text-slate-300 mb-1">
              Demo Role Switcher
            </label>
            <select
              id="role-switcher"
              value={currentUser.role}
              onChange={(e) => enterDemoRole(e.target.value as UserRole)}
              className="w-full px-2.5 py-1.5 text-xs bg-[#132E52] border border-white/15 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-[#14B8A6]"
            >
              <option value="admin">Administrator</option>
              <option value="receptionist">Receptionist</option>
              <option value="staff">Hotel Staff</option>
              <option value="customer">Customer / Guest</option>
            </select>
          </div>
        )}
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 h-screen sticky top-0 no-print">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0B1F3A]/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative w-64 max-w-[82vw] h-full shadow-xl">{SidebarContent}</div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-1.5 text-slate-600 hover:text-[#0B1F3A] rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                {ROLE_LABELS[currentUser.role]}
              </span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-[#0B1F3A] truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {mode === 'demo' && (
              <span className="hidden sm:inline text-xs font-medium text-[#936D21] whitespace-nowrap">
                Demo Mode · Sample Records
              </span>
            )}

            <div className="relative">
              <button
                type="button"
                aria-label={`Notifications (${unreadCount} unread)`}
                onClick={() => setNotifOpen((o) => !o)}
                className="relative p-2 text-slate-600 hover:text-[#0B1F3A] rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-[10px] font-bold text-white flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 max-w-[90vw] z-20 rounded-xl border border-slate-200 bg-white shadow-xl overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50">
                      <span className="text-xs font-semibold text-[#0B1F3A]">Notifications</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="text-[11px] font-medium text-[#0F766E] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                      {visibleNotifs.length === 0 ? (
                        <p className="p-4 text-xs text-slate-500 text-center">No notifications yet.</p>
                      ) : (
                        visibleNotifs.slice(0, 8).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => markNotificationRead(n.id)}
                            className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                              n.read ? 'opacity-65' : 'bg-[#EFFAF9]/40'
                            }`}
                          >
                            <p className="text-xs font-semibold text-[#0B1F3A]">{n.title}</p>
                            <p className="text-xs text-slate-600 mt-0.5 leading-snug">{n.message}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveView('profile')}
              className="flex items-center gap-2 text-sm text-[#0B1F3A] hover:text-[#0F766E] transition-colors whitespace-nowrap cursor-pointer"
            >
              <span className="w-7 h-7 rounded-full bg-[#0B1F3A] text-white text-xs font-semibold flex items-center justify-center">
                {currentUser.name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden md:inline font-medium">{currentUser.name}</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto animate-view">
          {children}
        </main>
      </div>
    </div>
  );
};
