import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { LoginPage } from './pages/LoginPage';
import { DashboardOverview } from './pages/DashboardOverview';
import { AlertsPage } from './pages/AlertsPage';
import { SimulationPage } from './pages/SimulationPage';
import { ResearchLabPage } from './pages/ResearchLabPage';
import { PolicySettingsPage } from './pages/PolicySettingsPage';
import { fetchDashboardMetrics, fetchAlerts, fetchPolicies } from './api/alertsApi';
import { checkBackendHealth } from './api/healthApi';
import { DashboardMetrics, SecurityAlert, SecurityPolicy } from './types/alert';

export const App: React.FC = () => {
  const [user, setUser] = useState<{ username: string; role: string; token: string } | null>(() => {
    const saved = localStorage.getItem('sentinel_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [systemOnline, setSystemOnline] = useState<boolean>(true);
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [alerts, setAlerts] = useState<SecurityAlert[]>([]);
  const [policies, setPolicies] = useState<SecurityPolicy[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<SecurityAlert | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadData = async () => {
    try {
      const [m, a, p, h] = await Promise.all([
        fetchDashboardMetrics().catch(() => null),
        fetchAlerts().catch(() => []),
        fetchPolicies().catch(() => []),
        checkBackendHealth().catch(() => null),
      ]);

      if (m) setMetrics(m);
      if (a) setAlerts(a);
      if (p) setPolicies(p);
      setSystemOnline(h?.status === 'UP');
    } catch (e) {
      setSystemOnline(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleLoginSuccess = (userData: { username: string; role: string; token: string }) => {
    setUser(userData);
    localStorage.setItem('sentinel_user', JSON.stringify(userData));
    loadData();
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('sentinel_user');
  };

  if (!user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        systemOnline={systemOnline}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'overview' && (
          <DashboardOverview
            metrics={metrics}
            loading={loading}
            onSelectAlert={(alert) => {
              setSelectedAlert(alert);
              setActiveTab('alerts');
            }}
            onNavigateToSim={() => setActiveTab('simulation')}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsPage
            alerts={alerts}
            selectedAlert={selectedAlert}
            onSelectAlert={setSelectedAlert}
            onRefreshAlerts={loadData}
          />
        )}

        {activeTab === 'simulation' && (
          <SimulationPage
            onRefreshData={loadData}
            onNavigateToAlerts={() => setActiveTab('alerts')}
          />
        )}

        {activeTab === 'research' && <ResearchLabPage />}

        {activeTab === 'policies' && (
          <PolicySettingsPage
            policies={policies}
            onRefreshPolicies={loadData}
          />
        )}
      </main>

      <footer className="py-5 border-t border-slate-900 bg-slate-950/80 text-center text-xs text-slate-500">
        SentinelAI Platform • Galgotias University Final-Year Research Project • 
        Mentored by Dr. Santosh Sahu • Ankur Budhauliya & Abhishek Kumar
      </footer>
    </div>
  );
};

export default App;
