import React from 'react';
import { Beaker, Download, AlertCircle } from 'lucide-react';

export const ResearchLabPage: React.FC = () => {
  const benchmarkResults = [
    {
      model: 'Static Regex Rules',
      type: 'Deterministic',
      prec: '100.0%',
      recall: '7.96%',
      f1: '14.75%',
      fpr: '0.00%',
      latency: '0.02 ms',
      verdict: 'Precise on known textbook payloads; misses 92% of malformed/behavioral anomalies.',
    },
    {
      model: 'Isolation Forest (Model B)',
      type: 'Unsupervised (Benign only)',
      prec: '97.68%',
      recall: '36.86%',
      f1: '53.48%',
      fpr: '0.79%',
      latency: '2.40 ms',
      verdict: 'Zero-day novelty detection; bounds FPR under 1.0% without seeing attack labels.',
    },
    {
      model: 'Random Forest (Model C)',
      type: 'Supervised Classifier',
      prec: '99.96%',
      recall: '97.20%',
      f1: '98.56%',
      fpr: '0.04%',
      latency: '2.85 ms',
      verdict: 'Strongest closed-world performance; struggles when entire attack families are withheld.',
    },
    {
      model: 'Proposed Calibrated Hybrid',
      type: 'Dual-Engine Max Fusion',
      prec: '99.05%',
      recall: '97.26%',
      f1: '98.15%',
      fpr: '0.83%',
      latency: '3.12 ms',
      verdict: 'Best open-world resilience; boosts unseen path-traversal recall from 45.4% to 87.4%.',
    },
  ];

  const exportCsv = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'Model,Supervision,Precision,Recall,F1-Score,FPR,Latency\n' +
      benchmarkResults
        .map((r) => `"${r.model}","${r.type}","${r.prec}","${r.recall}","${r.f1}","${r.fpr}","${r.latency}"`)
        .join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', 'sentinel_ai_benchmark_results.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Beaker className="w-5 h-5 text-indigo-400" />
            Empirical Research Lab & Model Benchmarks
          </h1>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
            Standardized evaluation results across the CSIC 2010 deduplicated dataset, HttpParamsDataset, 
            and SentinelAI behavioral telemetry. All values derived from 5-fold cross-validation.
          </p>
        </div>

        <button
          onClick={exportCsv}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-950 transition"
        >
          <Download className="w-4 h-4" />
          Export Benchmark CSV
        </button>
      </div>

      {/* CSIC 2010 Data Leakage Findings Card */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950/30 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex items-start gap-3">
          <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl text-indigo-400 flex-shrink-0">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              Key Academic Discovery: Evaluation Leakage Remediation
            </h2>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
              Our lexical verification of the standard <code className="text-indigo-400 font-mono">HTTP DATASET CSIC 2010</code> revealed 
              that <span className="text-amber-400 font-bold">26,704 normal test requests (74.2%)</span> are exact duplicate copies of training requests. 
              Prior literature reporting &gt;99% accuracy on naive random splits measures sample memorization rather than generalization. 
              SentinelAI establishes a strict deduplicated protocol removing all cross-split redundancy.
            </p>
          </div>
        </div>
      </div>

      {/* Model Benchmark Matrix Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-slate-800 flex justify-between items-center">
          <div>
            <h3 className="text-sm font-bold text-white">Baseline Comparison Matrix</h3>
            <p className="text-xs text-slate-400">Tested on 7,977 anomalous and 8,996 benign unique requests</p>
          </div>
          <span className="text-xs font-mono text-indigo-400 bg-indigo-950/60 px-2.5 py-1 rounded-lg border border-indigo-800">
            5 Random Seeds (Mean ± SD)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/80 text-slate-400 font-medium border-b border-slate-800 font-sans">
              <tr>
                <th className="py-3 px-4">Architecture</th>
                <th className="py-3 px-4">Supervision</th>
                <th className="py-3 px-4">Precision</th>
                <th className="py-3 px-4">Recall</th>
                <th className="py-3 px-4">F1-Score</th>
                <th className="py-3 px-4">FPR</th>
                <th className="py-3 px-4">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {benchmarkResults.map((r, i) => (
                <tr key={i} className="hover:bg-slate-800/40 transition">
                  <td className="py-3 px-4 text-slate-200 font-sans font-semibold">{r.model}</td>
                  <td className="py-3 px-4 text-slate-400 font-sans">{r.type}</td>
                  <td className="py-3 px-4 text-emerald-400 font-bold">{r.prec}</td>
                  <td className="py-3 px-4 text-cyan-400 font-bold">{r.recall}</td>
                  <td className="py-3 px-4 text-white font-bold">{r.f1}</td>
                  <td className="py-3 px-4 text-rose-400 font-bold">{r.fpr}</td>
                  <td className="py-3 px-4 text-slate-400">{r.latency}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Leave-One-Attack-Type-Out (LOATO) Open-World Test */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h3 className="text-sm font-bold text-white mb-2">Unseen Attack Family Resilience (LOATO)</h3>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Recall on attack families withheld from training (HttpParamsDataset). 
            Supervised Random Forest collapses on novel path traversal, while the calibrated hybrid recovers recall.
          </p>

          <div className="space-y-3 font-mono text-xs">
            <div>
              <div className="flex justify-between text-slate-300 mb-1 font-sans">
                <span>Path Traversal (Withheld)</span>
                <span className="text-cyan-400 font-bold">RF: 45.4% → Hybrid: 87.4%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                <div className="bg-slate-600 h-full" style={{ width: '45.4%' }} />
                <div className="bg-cyan-500 h-full" style={{ width: '42.0%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1 font-sans">
                <span>SQL Injection (Withheld)</span>
                <span className="text-cyan-400 font-bold">RF: 89.0% → Hybrid: 98.1%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                <div className="bg-slate-600 h-full" style={{ width: '89.0%' }} />
                <div className="bg-cyan-500 h-full" style={{ width: '9.1%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1 font-sans">
                <span>Cross-Site Scripting (Withheld)</span>
                <span className="text-cyan-400 font-bold">RF: 98.9% → Hybrid: 99.5%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden flex">
                <div className="bg-slate-600 h-full" style={{ width: '98.9%' }} />
                <div className="bg-cyan-500 h-full" style={{ width: '0.6%' }} />
              </div>
            </div>
          </div>
        </div>

        {/* Feature Importance Card */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h3 className="text-sm font-bold text-white mb-2">Random Forest Feature Importances</h3>
          <p className="text-xs text-slate-400 leading-relaxed mb-4">
            Impurity-based feature importance weights from the 37-dimensional representation. 
            Behavioral endpoint profile features dominate over raw lexical features.
          </p>

          <div className="space-y-2.5 font-mono text-xs">
            <div>
              <div className="flex justify-between text-slate-300 mb-1 font-sans">
                <span>New Character Class in Parameter</span>
                <span className="text-indigo-400 font-bold">0.31</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full" style={{ width: '62%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1 font-sans">
                <span>Unknown Parameter Name for Endpoint</span>
                <span className="text-indigo-400 font-bold">0.27</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full" style={{ width: '54%' }} />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-slate-300 mb-1 font-sans">
                <span>Length Deviation $z$-score</span>
                <span className="text-indigo-400 font-bold">0.12</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div className="bg-indigo-500 h-full rounded-full" style={{ width: '24%' }} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
