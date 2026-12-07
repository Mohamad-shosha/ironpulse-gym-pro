import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout, PageId } from './components/Layout';
import { ToastContainer } from './components/UI';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { CheckInKioskPage } from './pages/CheckInKioskPage';
import { MembersPage } from './pages/MembersPage';
import { PlansPage } from './pages/PlansPage';
import { DayPassesPage } from './pages/DayPassesPage';
import { ClassesPage } from './pages/ClassesPage';
import { PersonalTrainingPage } from './pages/PersonalTrainingPage';
import { InBodyNutritionPage } from './pages/InBodyNutritionPage';
import { PosStorePage } from './pages/PosStorePage';
import { StaffPayrollPage } from './pages/StaffPayrollPage';
import { FinanceShiftsPage } from './pages/FinanceShiftsPage';
import { EquipmentPage } from './pages/EquipmentPage';
import { SettingsPage } from './pages/SettingsPage';

const AppContent: React.FC = () => {
  const { user, authLoading } = useApp();
  const [page, setPage] = useState<PageId>('dashboard');

  if (authLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#090B10] gap-4">
        <img src="./assets/gym-logo.png" alt="Loading" className="w-16 h-16 rounded-2xl animate-pulse" />
        <p className="text-emerald-400 font-bold text-sm tracking-widest">IRONPULSE PRO...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginPage />
        <ToastContainer />
      </>
    );
  }

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardPage onNavigate={setPage} />;
      case 'checkin': return <CheckInKioskPage />;
      case 'members': return <MembersPage />;
      case 'plans': return <PlansPage />;
      case 'daypasses': return <DayPassesPage />;
      case 'classes': return <ClassesPage />;
      case 'pt': return <PersonalTrainingPage />;
      case 'inbody': return <InBodyNutritionPage />;
      case 'pos': return <PosStorePage />;
      case 'staff': return <StaffPayrollPage />;
      case 'finance': return <FinanceShiftsPage />;
      case 'equipment': return <EquipmentPage />;
      case 'settings': return <SettingsPage />;
      default: return <DashboardPage onNavigate={setPage} />;
    }
  };

  return (
    <>
      <Layout activePage={page} onNavigate={setPage}>
        {renderPage()}
      </Layout>
      <ToastContainer />
    </>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
