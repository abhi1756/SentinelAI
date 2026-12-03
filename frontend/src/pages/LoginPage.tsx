import React, { useState } from 'react';
import axios from 'axios';
import { Shield, Lock, User as UserIcon, ArrowRight, KeyRound } from 'lucide-react';

interface LoginPageProps {
  onLoginSuccess: (user: { username: string; role: string; token: string }) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const resp = await axios.post('/api/v1/auth/login', { username, password });
      onLoginSuccess(resp.data);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Invalid credentials or backend unreachable.');
    } finally {
      setLoading(false);
    }
  };

  const quickLogin = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setLoading(true);
    axios.post('/api/v1/auth/login', { username: u, password: p })
      .then(resp => onLoginSuccess(resp.data))
      .catch(err => setError(err.response?.data?.error || 'Login failed'))
      .finally(() => setLoading(false));
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      {/* Background cyber grid effect */}
      <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-25" />

      <div className="sm:mx-auto sm:w-full sm:max-w-md z-10">
        <div className="flex justify-center">
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl shadow-lg shadow-cyan-950/50">
            <Shield className="w-10 h-10 text-cyan-400" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-3xl font-extrabold text-white tracking-tight">
          SentinelAI Platform
        </h2>
        <p className="mt-1 text-center text-sm text-slate-400">
          AI-Based API Security & Behavioral Anomaly Detection
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-10 px-4">
        <div className="bg-slate-900/90 border border-slate-800 py-8 px-6 shadow-2xl rounded-2xl sm:px-10 backdrop-blur-xl">
          {error && (
            <div className="mb-5 p-3 rounded-xl bg-rose-950/40 border border-rose-900/60 text-rose-300 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Username</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <UserIcon className="w-4 h-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  placeholder="admin or analyst"
                  className="block w-full pl-9 pr-3 py-2 bg-slate-950/70 border border-slate-700/80 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-500">
                  <Lock className="w-4 h-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="block w-full pl-9 pr-3 py-2 bg-slate-950/70 border border-slate-700/80 rounded-lg text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500 transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 flex items-center justify-center gap-2 py-2.5 px-4 bg-cyan-600 hover:bg-cyan-500 active:bg-cyan-700 text-white font-medium rounded-lg text-sm shadow-lg shadow-cyan-900/30 transition disabled:opacity-50"
            >
              {loading ? 'Authenticating...' : 'Sign in to Console'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Demo Login Buttons for Viva Defense */}
          <div className="mt-6 pt-6 border-t border-slate-800">
            <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-3">
              <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
              <span>Viva Demonstration One-Click Access:</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => quickLogin('admin', 'admin123')}
                className="py-1.5 px-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 rounded-lg font-mono transition"
              >
                Login as <span className="text-cyan-400 font-semibold">Admin</span>
              </button>
              <button
                type="button"
                onClick={() => quickLogin('analyst', 'analyst123')}
                className="py-1.5 px-3 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 rounded-lg font-mono transition"
              >
                Login as <span className="text-indigo-400 font-semibold">Analyst</span>
              </button>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          Galgotias University • Department of Computer Science & Engineering
        </p>
      </div>
    </div>
  );
};
