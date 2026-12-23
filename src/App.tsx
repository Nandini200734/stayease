/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { StayEaseProvider, useStayEase } from './context/StayEaseContext';
import { AuthScreen } from './components/AuthScreen';
import { LayoutShell } from './components/LayoutShell';
import { DashboardView } from './components/DashboardView';
import { RoomsView } from './components/RoomsView';
import { BookingsView } from './components/BookingsView';
import { CustomersView, StaffView } from './components/PeopleView';
import { BillingView, HousekeepingView } from './components/OperationsView';
import { ComfortAnalyticsView, ComfortZoneView, ReviewsView } from './components/ComfortZoneView';
import { SilentServiceView } from './components/SilentServiceView';
import { LostFoundView } from './components/LostFoundView';
import { ProfileView, ReportsView, SettingsView } from './components/InsightsAndAccountView';
import { ErrorBoundary, ToastContainer } from './components/ui/Primitives';

const AppRouter: React.FC = () => {
  const { authReady, currentUser, activeView, toasts, dismissToast } = useStayEase();

  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9]">
        <div className="text-center">
          <p className="font-display text-2xl font-bold text-[#0B1F3A]">StayEase</p>
          <p className="text-xs text-slate-500 mt-1">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthScreen />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const role = currentUser.role;
  const isAdmin = role === 'admin';
  const isReception = role === 'receptionist';
  const isStaff = role === 'staff';

  let content: React.ReactNode = <DashboardView />;
  switch (activeView) {
    case 'dashboard':
      content = <DashboardView />;
      break;
    case 'rooms':
      content = <RoomsView />;
      break;
    case 'bookings':
      content = <BookingsView presetFilter="All" />;
      break;
    case 'checkin':
      content = isAdmin || isReception ? <BookingsView presetFilter="CheckIn" /> : <DashboardView />;
      break;
    case 'checkout':
      content = isAdmin || isReception ? <BookingsView presetFilter="CheckOut" /> : <DashboardView />;
      break;
    case 'customers':
      content = isAdmin || isReception ? <CustomersView /> : <DashboardView />;
      break;
    case 'comfort-zone':
      content = <ComfortZoneView />;
      break;
    case 'comfort-analytics':
      content = isAdmin || isReception ? <ComfortAnalyticsView /> : <ComfortZoneView />;
      break;
    case 'reviews':
      content = <ReviewsView />;
      break;
    case 'silent-service':
      content = <SilentServiceView />;
      break;
    case 'lost-found':
      content = <LostFoundView />;
      break;
    case 'staff':
      content = isAdmin ? <StaffView /> : <DashboardView />;
      break;
    case 'housekeeping':
      content = isAdmin || isReception || isStaff ? <HousekeepingView /> : <DashboardView />;
      break;
    case 'billing':
      content = isAdmin || isReception ? <BillingView /> : <DashboardView />;
      break;
    case 'reports':
      content = isAdmin ? <ReportsView /> : <DashboardView />;
      break;
    case 'profile':
      content = <ProfileView />;
      break;
    case 'settings':
      content = isAdmin ? <SettingsView /> : <ProfileView />;
      break;
    default:
      content = <DashboardView />;
  }

  return (
    <LayoutShell>
      {content}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </LayoutShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StayEaseProvider>
        <AppRouter />
      </StayEaseProvider>
    </ErrorBoundary>
  );
}
