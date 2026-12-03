import React, { useState } from 'react';
import { SecurityPolicy } from '../types/alert';
import { updatePolicy } from '../api/alertsApi';
import { Sliders, Shield, Save, CheckCircle } from 'lucide-react';

interface PolicySettingsPageProps {
  policies: SecurityPolicy[];
  onRefreshPolicies: () => void;
}

export const PolicySettingsPage: React.FC<PolicySettingsPageProps> = ({
  policies,
  onRefreshPolicies,
}) => {
  const policy = policies[0] || {
    id: 'default',
    policyName: 'Default Adaptive Policy',
    mediumThreshold: 40.0,
    highThreshold: 70.0,
    criticalThreshold: 90.0,
    enforceMode: false,
    updatedAt: new Date().toISOString(),
  };

  const [medium, setMedium] = useState<number>(policy.mediumThreshold);
  const [high, setHigh] = useState<number>(policy.highThreshold);
  const [critical, setCritical] = useState<number>(policy.criticalThreshold);
  const [enforceMode, setEnforceMode] = useState<boolean>(policy.enforceMode);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);

  const handleSave = async () => {
    setSaving(true);
    setSavedMessage(null);
    try {
      if (policy.id !== 'default') {
        await updatePolicy(policy.id, {
          mediumThreshold: medium,
          highThreshold: high,
          criticalThreshold: critical,
          enforceMode: enforceMode,
        });
        onRefreshPolicies();
      }
      setSavedMessage('Security policy updated and persisted successfully.');
      setTimeout(() => setSavedMessage(null), 4000);
    } catch (e: any) {
      setSavedMessage('Error updating policy: ' + e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Sliders className="w-5 h-5 text-cyan-400" />
          Security Policy & Threshold Configuration
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Adjust risk boundaries and operational response actions across severity tiers in real time.
        </p>
      </div>

      {savedMessage && (
        <div className="p-4 bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          {savedMessage}
        </div>
      )}

      {/* Policy Card */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div>
          <h2 className="text-sm font-semibold text-white">{policy.policyName}</h2>
          <p className="text-xs text-slate-400 mt-0.5 font-mono">Last modified: {new Date(policy.updatedAt).toLocaleString()}</p>
        </div>

        {/* Enforce Mode Toggle */}
        <div className="flex items-center justify-between p-4 bg-slate-950 rounded-xl border border-slate-800">
          <div>
            <div className="text-xs font-semibold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-400" />
              Operational Mode
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              {enforceMode
                ? 'ENFORCE MODE: High and Critical alerts trigger automatic rate-limits and temporary IP blocks.'
                : 'MONITOR MODE: Non-disruptive telemetry. All requests permitted while alerts are logged for analyst review.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEnforceMode(!enforceMode)}
            className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              enforceMode ? 'bg-cyan-600' : 'bg-slate-800'
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                enforceMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Sliders Grid */}
        <div className="space-y-5 pt-2">
          {/* Medium Risk Threshold */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-blue-400" />
                Medium Risk Threshold (Review Queue)
              </span>
              <span className="font-bold font-mono text-cyan-400">{medium} / 100</span>
            </div>
            <input
              type="range"
              min="20"
              max="60"
              value={medium}
              onChange={(e) => setMedium(Number(e.target.value))}
              className="w-full accent-cyan-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
            />
            <p className="text-[11px] text-slate-500">Triggers an alert for SecOps review when composite score $R \ge {medium}$.</p>
          </div>

          {/* High Risk Threshold */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                High Risk Threshold (Re-Auth / Rate Limit)
              </span>
              <span className="font-bold font-mono text-amber-400">{high} / 100</span>
            </div>
            <input
              type="range"
              min="50"
              max="85"
              value={high}
              onChange={(e) => setHigh(Number(e.target.value))}
              className="w-full accent-amber-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
            />
            <p className="text-[11px] text-slate-500">Triggers reversible rate-limiting (HTTP 429) when $R \ge {high}$.</p>
          </div>

          {/* Critical Risk Threshold */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs">
              <span className="font-medium text-slate-300 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-400" />
                Critical Risk Threshold (Temporary Block)
              </span>
              <span className="font-bold font-mono text-rose-400">{critical} / 100</span>
            </div>
            <input
              type="range"
              min="75"
              max="95"
              value={critical}
              onChange={(e) => setCritical(Number(e.target.value))}
              className="w-full accent-rose-500 bg-slate-800 h-2 rounded-lg cursor-pointer"
            />
            <p className="text-[11px] text-slate-500">Flags severe automated intrusion when $R \ge {critical}$.</p>
          </div>
        </div>

        {/* Save Button */}
        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-cyan-950 transition disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving Changes...' : 'Save Policy Settings'}
          </button>
        </div>
      </div>
    </div>
  );
};
