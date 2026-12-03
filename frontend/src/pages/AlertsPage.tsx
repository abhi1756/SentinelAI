import React, { useState } from 'react';
import { SecurityAlert, AlertStatus } from '../types/alert';
import { updateAlertStatus } from '../api/alertsApi';
import { AlertOctagon, Search, ShieldAlert, Cpu, Brain } from 'lucide-react';

interface AlertsPageProps {
  alerts: SecurityAlert[];
  selectedAlert: SecurityAlert | null;
  onSelectAlert: (alert: SecurityAlert | null) => void;
  onRefreshAlerts: () => void;
}

export const AlertsPage: React.FC<AlertsPageProps> = ({
  alerts,
  selectedAlert,
  onSelectAlert,
  onRefreshAlerts,
}) => {
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [updating, setUpdating] = useState<boolean>(false);

  const filteredAlerts = alerts.filter((alert) => {
    if (severityFilter !== 'ALL' && alert.severity !== severityFilter) return false;
    if (statusFilter !== 'ALL' && alert.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      return (
        alert.clientHash.toLowerCase().includes(q) ||
        alert.alertType.toLowerCase().includes(q) ||
        alert.explanation.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusChange = async (alertId: string, newStatus: AlertStatus) => {
    setUpdating(true);
    try {
      await updateAlertStatus(alertId, newStatus);
      onRefreshAlerts();
      if (selectedAlert && selectedAlert.id === alertId) {
        selectedAlert.status = newStatus;
      }
    } catch (e) {
      console.error('Failed to update status', e);
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-slate-900/80 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-rose-400" />
            Security Alert Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Explainable anomaly incidents flagged by the hybrid scoring engine
          </p>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by client hash or factor..."
            className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition"
          />
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((sev) => (
            <button
              key={sev}
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition ${
                severityFilter === sev
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5">
          {['ALL', 'NEW', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition ${
                statusFilter === st
                  ? 'bg-slate-700 text-cyan-300 border border-cyan-500/40'
                  : 'bg-slate-900/60 hover:bg-slate-800 text-slate-400 border border-slate-800/80'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/80 text-slate-400 font-medium border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Threat Family</th>
                <th className="py-3 px-4">Client Pseudonym</th>
                <th className="py-3 px-4">Risk Score</th>
                <th className="py-3 px-4">Primary Factor</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono">
              {filteredAlerts.length > 0 ? (
                filteredAlerts.map((alert) => (
                  <tr
                    key={alert.id}
                    onClick={() => onSelectAlert(alert)}
                    className="hover:bg-slate-800/40 cursor-pointer transition"
                  >
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        alert.severity === 'CRITICAL' ? 'bg-rose-950 text-rose-300 border border-rose-800' :
                        alert.severity === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                        'bg-blue-950 text-blue-300 border border-blue-800'
                      }`}>
                        {alert.severity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-200 font-sans font-medium">{alert.alertType}</td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">{alert.clientHash.substring(0, 14)}...</td>
                    <td className="py-3 px-4 font-bold text-white">{alert.compositeRiskScore.toFixed(1)}/100</td>
                    <td className="py-3 px-4 text-slate-300 font-sans truncate max-w-xs">{alert.explanation}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        alert.status === 'NEW' ? 'bg-rose-900/40 text-rose-300 border border-rose-700/50' :
                        alert.status === 'INVESTIGATING' ? 'bg-amber-900/40 text-amber-300 border border-amber-700/50' :
                        alert.status === 'RESOLVED' ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-700/50' :
                        'bg-slate-800 text-slate-400'
                      }`}>
                        {alert.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectAlert(alert);
                        }}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-cyan-400 rounded-lg text-xs font-sans transition"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="text-center py-12 text-slate-500 font-sans">
                    No matching alerts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Detail Slide-Over Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <span className={`px-2.5 py-1 rounded text-xs font-bold ${
                  selectedAlert.severity === 'CRITICAL' ? 'bg-rose-950 text-rose-300 border border-rose-800' :
                  selectedAlert.severity === 'HIGH' ? 'bg-amber-950 text-amber-300 border border-amber-800' :
                  'bg-blue-950 text-blue-300 border border-blue-800'
                }`}>
                  {selectedAlert.severity}
                </span>
                <h2 className="text-lg font-bold text-white">{selectedAlert.alertType}</h2>
              </div>
              <button
                onClick={() => onSelectAlert(null)}
                className="text-slate-400 hover:text-slate-200 p-1 rounded-lg hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            {/* Composite Risk Metric */}
            <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800/80">
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold text-slate-300">Composite Risk Score</span>
                <span className="text-lg font-bold font-mono text-cyan-400">
                  {selectedAlert.compositeRiskScore.toFixed(1)} / 100
                </span>
              </div>
              <div className="w-full bg-slate-800 h-2.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    selectedAlert.compositeRiskScore >= 90 ? 'bg-rose-500' :
                    selectedAlert.compositeRiskScore >= 70 ? 'bg-amber-500' : 'bg-cyan-500'
                  }`}
                  style={{ width: `${selectedAlert.compositeRiskScore}%` }}
                />
              </div>
            </div>

            {/* Sub-Model Scores */}
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-blue-400" /> Rules
                </div>
                <div className="text-base font-bold font-mono text-white mt-1">
                  {(selectedAlert.ruleScore * 100).toFixed(0)}%
                </div>
              </div>
              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <Cpu className="w-3.5 h-3.5 text-indigo-400" /> Isolation Forest
                </div>
                <div className="text-base font-bold font-mono text-white mt-1">
                  {(selectedAlert.isolationForestScore * 100).toFixed(0)}%
                </div>
              </div>
              <div className="p-3 bg-slate-950/60 border border-slate-800 rounded-xl text-center">
                <div className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                  <Brain className="w-3.5 h-3.5 text-purple-400" /> Random Forest
                </div>
                <div className="text-base font-bold font-mono text-white mt-1">
                  {(selectedAlert.randomForestProb * 100).toFixed(0)}%
                </div>
              </div>
            </div>

            {/* Human-Readable Explanation */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-300">Feature Attributions & Explanation</label>
              <div className="p-3.5 bg-slate-950/80 border border-slate-800/90 rounded-xl text-xs text-slate-300 font-mono leading-relaxed">
                {selectedAlert.explanation}
              </div>
            </div>

            {/* Client Hash & Action */}
            <div className="grid grid-cols-2 gap-4 text-xs font-mono text-slate-400">
              <div>
                <span className="block text-slate-500">Client Pseudonym:</span>
                <span className="text-slate-200">{selectedAlert.clientHash}</span>
              </div>
              <div>
                <span className="block text-slate-500">Recommended Action:</span>
                <span className="text-cyan-400 font-bold">{selectedAlert.recommendedAction}</span>
              </div>
            </div>

            {/* Status Change Toggles */}
            <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-400">Triage Status:</span>
                {(['NEW', 'INVESTIGATING', 'RESOLVED', 'FALSE_POSITIVE'] as AlertStatus[]).map((st) => (
                  <button
                    key={st}
                    disabled={updating}
                    onClick={() => handleStatusChange(selectedAlert.id, st)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono transition ${
                      selectedAlert.status === st
                        ? 'bg-cyan-600 text-white font-bold'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <button
                onClick={() => onSelectAlert(null)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs rounded-xl font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
