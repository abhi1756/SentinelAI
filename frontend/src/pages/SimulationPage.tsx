import React, { useState } from 'react';
import { simulateTraffic } from '../api/alertsApi';
import { Terminal, ShieldAlert, KeyRound, Database, RefreshCw, Zap, CheckCircle2, ArrowRight } from 'lucide-react';

interface SimulationPageProps {
  onRefreshData: () => void;
  onNavigateToAlerts: () => void;
}

export const SimulationPage: React.FC<SimulationPageProps> = ({
  onRefreshData,
  onNavigateToAlerts,
}) => {
  const [loadingScenario, setLoadingScenario] = useState<string | null>(null);
  const [logs, setLogs] = useState<Array<{ time: string; msg: string; type: string }>>([]);

  const runSimulation = async (scenario: string, title: string) => {
    setLoadingScenario(scenario);
    addLog(`[DISPATCH] Launching simulation: ${title}...`, 'info');

    try {
      const resp = await simulateTraffic(scenario);
      addLog(`[SUCCESS] Generated ${resp.eventsGenerated} events for client ${resp.clientHash}`, 'success');
      addLog(`[PIPELINE] Sliding window aggregated. Machine learning inference evaluated.`, 'info');
      onRefreshData();
    } catch (err: any) {
      addLog(`[ERROR] Simulation failed: ${err.message}`, 'error');
    } finally {
      setLoadingScenario(null);
    }
  };

  const addLog = (msg: string, type: 'info' | 'success' | 'error') => {
    const time = new Date().toLocaleTimeString();
    setLogs((prev) => [{ time, msg, type }, ...prev.slice(0, 49)]);
  };

  const scenarios = [
    {
      id: 'NORMAL',
      title: 'Legitimate Banking Browsing',
      category: 'Benign Baseline',
      desc: 'Simulates normal user requests to /accounts/me and small transfers. Expected: LOW risk ($R < 40$), status ALLOW.',
      icon: CheckCircle2,
      color: 'emerald',
      badge: 'Normal Baseline',
    },
    {
      id: 'BRUTE_FORCE',
      title: 'Credential Stuffing Attack',
      category: 'OWASP API2: Broken Auth',
      desc: 'Generates 8 rapid failed authentication attempts (401) on /demo/auth/login. Expected: HIGH/CRITICAL alert ($R > 75$).',
      icon: KeyRound,
      color: 'rose',
      badge: 'Brute-Force',
    },
    {
      id: 'BOLA',
      title: 'BOLA / IDOR Resource Enumeration',
      category: 'OWASP API1: BOLA',
      desc: 'Probes 22 sequential user account IDs (/accounts/{id}) in 15 seconds. Expected: CRITICAL alert ($R > 85$).',
      icon: Database,
      color: 'purple',
      badge: 'IDOR / BOLA',
    },
    {
      id: 'SCAN',
      title: 'Endpoint Reconnaissance Scan',
      category: 'OWASP API8: Misconfiguration',
      desc: 'Scans non-existent endpoints (/admin, /actuator/env, /backup.sql) with > 80% 404 errors. Expected: HIGH alert.',
      icon: ShieldAlert,
      color: 'amber',
      badge: 'Directory Scan',
    },
    {
      id: 'BURST',
      title: 'Rate-Limit Flooding Burst',
      category: 'OWASP API4: Unrestricted Resource',
      desc: 'Fires 115 requests within 10 seconds to test sliding-window burst detection and rate limiting.',
      icon: Zap,
      color: 'cyan',
      badge: 'DDoS / Burst',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-400" />
            Red-Team Traffic Simulation Studio
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Generate synthetic behavioral traffic to exercise the complete pipeline in real-time. 
            Events pass through the Spring Boot telemetry filter, sliding-window buffer, and Python ML model.
          </p>
        </div>

        <button
          onClick={onNavigateToAlerts}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-semibold rounded-xl border border-slate-700 transition"
        >
          View Generated Alerts
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Grid of Simulation Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {scenarios.map((sc) => {
          const Icon = sc.icon;
          const isLoading = loadingScenario === sc.id;
          return (
            <div
              key={sc.id}
              className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between hover:border-slate-700 transition"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {sc.category}
                  </span>
                  <div className={`p-1.5 rounded-lg bg-${sc.color}-500/10 text-${sc.color}-400`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                <h3 className="text-sm font-bold text-white mb-1.5">{sc.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed mb-4">{sc.desc}</p>
              </div>

              <button
                disabled={isLoading}
                onClick={() => runSimulation(sc.id, sc.title)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                  sc.id === 'NORMAL'
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-lg shadow-cyan-950'
                } disabled:opacity-50`}
              >
                {isLoading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    Simulating Traffic...
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    Execute Scenario
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Real-Time Simulation Execution Console */}
      <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            <span className="text-xs font-mono font-semibold text-slate-300">Live Traffic Dispatch Console</span>
          </div>
          <button
            onClick={() => setLogs([])}
            className="text-[11px] text-slate-500 hover:text-slate-300 font-mono"
          >
            Clear Console
          </button>
        </div>

        <div className="font-mono text-xs space-y-1.5 max-h-48 overflow-y-auto">
          {logs.length > 0 ? (
            logs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-2">
                <span className="text-slate-600">[{log.time}]</span>
                <span
                  className={
                    log.type === 'error'
                      ? 'text-rose-400'
                      : log.type === 'success'
                      ? 'text-emerald-400'
                      : 'text-cyan-300'
                  }
                >
                  {log.msg}
                </span>
              </div>
            ))
          ) : (
            <div className="text-slate-600 py-4 text-center">
              Click any scenario above to test the detection engine and view live execution logs.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
