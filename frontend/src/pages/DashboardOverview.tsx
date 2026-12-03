import React from 'react';
import { DashboardMetrics, SecurityAlert } from '../types/alert';
import { Activity, ShieldAlert, Clock, AlertTriangle, ArrowUpRight } from 'lucide-react';

interface DashboardOverviewProps {
  metrics: DashboardMetrics | null;
  loading?: boolean;
  onSelectAlert: (alert: SecurityAlert) => void;
  onNavigateToSim: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  metrics,
  onSelectAlert,
  onNavigateToSim,
}) => {
  return (
    <div className="space-y-6">
      {/* Top Banner / Hero */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-6 bg-gradient-to-r from-slate-900 via-slate-900 to-cyan-950/40 border border-slate-800 rounded-2xl shadow-xl gap-4">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight flex items-center gap-2">
            Runtime Security Overview
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Continuous behavioral observation of protected REST APIs. Request windows are evaluated across 
            deterministic rules, Isolation Forest novelty detectors, and supervised classifiers.
          </p>
        </div>
        <button
          onClick={onNavigateToSim}
          className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-cyan-950 transition self-start sm:self-auto"
        >
          <span>Red-Team Simulation Studio</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Requests */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Telemetry Events</span>
            <div className="p-2 bg-blue-500/10 text-blue-400 rounded-lg">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-white font-mono">
              {metrics ? metrics.totalRequests.toLocaleString() : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Intercepted & Sanitized</p>
          </div>
        </div>

        {/* Anomalies Detected */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Anomalies Detected</span>
            <div className="p-2 bg-amber-500/10 text-amber-400 rounded-lg">
              <ShieldAlert className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-amber-400 font-mono">
              {metrics ? metrics.totalAlerts : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Composite Risk $R \ge 40$</p>
          </div>
        </div>

        {/* High & Critical Threats */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Critical / High Alerts</span>
            <div className="p-2 bg-rose-500/10 text-rose-400 rounded-lg">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-rose-400 font-mono">
              {metrics ? (metrics.criticalAlerts + metrics.highAlerts) : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Mitigated or Challenged</p>
          </div>
        </div>

        {/* Average Latency */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Telemetry Processing</span>
            <div className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-emerald-400 font-mono">
              {metrics ? `${metrics.averageLatencyMs} ms` : '—'}
            </div>
            <p className="text-[11px] text-slate-400 mt-1">Filter + Aggregator Overhead</p>
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Alerts & Live Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 cols: Recent Security Incidents */}
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Recent Security Incidents</h2>
              <p className="text-xs text-slate-400">Latest explainable anomaly detection triggers</p>
            </div>
            <span className="text-xs font-mono text-cyan-400 bg-cyan-950/60 px-2.5 py-0.5 rounded-full border border-cyan-800">
              Live Feed
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/80 text-slate-400 font-medium border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3">Severity</th>
                  <th className="py-2.5 px-3">Threat Type</th>
                  <th className="py-2.5 px-3">Client Hash</th>
                  <th className="py-2.5 px-3">Risk Score</th>
                  <th className="py-2.5 px-3">Primary Factor</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-mono">
                {metrics && metrics.recentAlerts.length > 0 ? (
                  metrics.recentAlerts.map((alert) => (
                    <tr key={alert.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          alert.severity === 'CRITICAL' ? 'bg-rose-950 text-rose-300 border border-rose-800' :
                          alert.severity === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                          'bg-blue-950 text-blue-300 border border-blue-800'
                        }`}>
                          {alert.severity}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-slate-200 font-sans font-medium">{alert.alertType}</td>
                      <td className="py-2.5 px-3 text-slate-400 font-mono text-[11px]">{alert.clientHash.substring(0, 12)}...</td>
                      <td className="py-2.5 px-3 font-bold text-white">{alert.compositeRiskScore.toFixed(1)}</td>
                      <td className="py-2.5 px-3 text-slate-300 font-sans truncate max-w-xs">{alert.explanation}</td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => onSelectAlert(alert)}
                          className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded text-[11px] font-sans transition"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="text-center py-8 text-slate-500 font-sans">
                      No security alerts recorded yet. Run a simulation scenario to trigger alerts.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right col: Real-Time Telemetry Event Log */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Live Telemetry Ingestion</h2>
              <p className="text-xs text-slate-400">Incoming request pipeline</p>
            </div>
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
          </div>

          <div className="space-y-2 flex-1 overflow-y-auto max-h-[360px] pr-1">
            {metrics && metrics.recentEvents.length > 0 ? (
              metrics.recentEvents.map((ev) => (
                <div key={ev.id} className="p-2.5 bg-slate-950/60 border border-slate-800/80 rounded-lg text-xs font-mono flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      ev.method === 'GET' ? 'bg-blue-950 text-blue-400' :
                      ev.method === 'POST' ? 'bg-emerald-950 text-emerald-400' : 'bg-purple-950 text-purple-400'
                    }`}>
                      {ev.method}
                    </span>
                    <span className="text-slate-300 truncate text-[11px]" title={ev.uriTemplate}>
                      {ev.uriTemplate}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className={`text-[10px] font-bold ${ev.responseStatus >= 400 ? 'text-rose-400' : 'text-emerald-400'}`}>
                      {ev.responseStatus}
                    </span>
                    <span className="text-[10px] text-slate-500">{ev.responseTimeMs}ms</span>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 text-slate-500 text-xs font-sans">
                Awaiting HTTP request traffic...
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
