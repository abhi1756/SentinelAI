import React, { useState, useEffect } from 'react';
import { checkBackendHealth, checkMlHealth } from '../api/healthApi';
import { BackendHealthResponse, MlHealthResponse } from '../types/health';
import { ShieldCheck, AlertTriangle, CheckCircle2, Server, Brain, Database, RefreshCw } from 'lucide-react';

export const HealthStatus: React.FC = () => {
  const [backendHealth, setBackendHealth] = useState<BackendHealthResponse | null>(null);
  const [mlHealth, setMlHealth] = useState<MlHealthResponse | null>(null);
  const [backendError, setBackendError] = useState<string | null>(null);
  const [mlError, setMlError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const fetchHealth = async () => {
    setLoading(true);
    setBackendError(null);
    setMlError(null);

    try {
      const bData = await checkBackendHealth();
      setBackendHealth(bData);
    } catch (err: any) {
      setBackendError(err.message || 'Failed to reach Spring Boot Backend (Port 8080)');
      setBackendHealth(null);
    }

    try {
      const mlData = await checkMlHealth();
      setMlHealth(mlData);
    } catch (err: any) {
      setMlError(err.message || 'Failed to reach Python ML Service (Port 8000)');
      setMlHealth(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
    const interval = setInterval(fetchHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-800 gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600/20 border border-blue-500/30 rounded-xl">
              <ShieldCheck className="w-8 h-8 text-blue-400" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
                SentinelAI <span className="text-xs px-2 py-0.5 rounded-full bg-blue-900/60 text-blue-300 border border-blue-700/50">v1.0.0</span>
              </h1>
              <p className="text-sm text-slate-400">AI-Based API Security & Anomaly Detection Platform</p>
            </div>
          </div>
        </div>

        <button
          onClick={fetchHealth}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-600 text-slate-200 text-sm font-medium rounded-lg border border-slate-700 transition"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh Services
        </button>
      </div>

      {/* Service Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        {/* Backend Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-lg text-emerald-400">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Java Backend Core</h2>
                <p className="text-xs text-slate-400">Spring Boot 3.3.x • Java 21</p>
              </div>
            </div>
            {backendHealth?.status === 'UP' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" /> ONLINE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950 text-rose-400 border border-rose-800">
                <AlertTriangle className="w-3.5 h-3.5" /> OFFLINE
              </span>
            )}
          </div>

          {backendHealth ? (
            <div className="space-y-3 text-sm text-slate-300 mt-4 pt-4 border-t border-slate-800/80">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Endpoint:</span>
                <span className="font-mono text-xs text-slate-200 bg-slate-800 px-2 py-0.5 rounded">http://localhost:8080/api/v1/health</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Database Status:</span>
                <span className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                  <Database className="w-3.5 h-3.5" /> {backendHealth.database}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">ML Forwarding Target:</span>
                <span className="font-mono text-xs text-slate-300">{backendHealth.configuredMlServiceUrl}</span>
              </div>
            </div>
          ) : (
            <div className="mt-4 p-3.5 bg-rose-950/40 border border-rose-900/50 rounded-xl text-xs text-rose-300">
              {backendError || 'Waiting for Spring Boot backend on port 8080...'}
            </div>
          )}
        </div>

        {/* Python ML Service Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 relative overflow-hidden shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-lg text-blue-400">
                <Brain className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">ML Inference Engine</h2>
                <p className="text-xs text-slate-400">Python 3.11+ • FastAPI • scikit-learn</p>
              </div>
            </div>
            {mlHealth?.status === 'UP' ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5" /> ONLINE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-950 text-rose-400 border border-rose-800">
                <AlertTriangle className="w-3.5 h-3.5" /> OFFLINE
              </span>
            )}
          </div>

          {mlHealth ? (
            <div className="space-y-3 text-sm text-slate-300 mt-4 pt-4 border-t border-slate-800/80">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Endpoint:</span>
                <span className="font-mono text-xs text-slate-200 bg-slate-800 px-2 py-0.5 rounded">http://localhost:8000/health</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Active Models:</span>
                <div className="flex gap-1.5 text-xs">
                  <span className="px-2 py-0.5 bg-blue-900/40 text-blue-300 border border-blue-700/40 rounded">Rules</span>
                  <span className="px-2 py-0.5 bg-indigo-900/40 text-indigo-300 border border-indigo-700/40 rounded">IsolationForest</span>
                  <span className="px-2 py-0.5 bg-purple-900/40 text-purple-300 border border-purple-700/40 rounded">RandomForest</span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Uptime:</span>
                <span className="font-mono text-xs text-slate-300">{mlHealth.uptime_seconds}s</span>
              </div>
            </div>
          ) : (
            <div className="mt-4 p-3.5 bg-rose-950/40 border border-rose-900/50 rounded-xl text-xs text-rose-300">
              {mlError || 'Waiting for Python FastAPI service on port 8000...'}
            </div>
          )}
        </div>
      </div>

      {/* Architecture Verification Footer */}
      <div className="mt-8 p-6 bg-slate-900/40 border border-slate-800/80 rounded-2xl">
        <h3 className="text-sm font-semibold text-slate-200 mb-2">Development Monorepo Status</h3>
        <p className="text-xs text-slate-400 leading-relaxed">
          The monorepo structure is established. Frontend proxy is active on port <code className="text-blue-400">5173</code> forwarding 
          <code className="text-slate-300"> /api/*</code> to Spring Boot (<code className="text-emerald-400">8080</code>) and 
          <code className="text-slate-300"> /ml/*</code> to FastAPI (<code className="text-indigo-400">8000</code>).
        </p>
      </div>
    </div>
  );
};
