import React, { useState, useEffect } from 'react';

interface ProgressBarProps {
  current: number;
  total: number;
  currentDomain?: string;
}

const ProgressBar: React.FC<ProgressBarProps> = ({ current, total, currentDomain }) => {
  const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
  const [startTime] = useState(Date.now());
  const [estimatedTime, setEstimatedTime] = useState<string>('Calculating...');

  useEffect(() => {
    if (current > 0) {
      const elapsed = (Date.now() - startTime) / 1000; // seconds
      const avgTimePerDomain = elapsed / current;
      const remaining = (total - current) * avgTimePerDomain;

      if (remaining < 60) {
        setEstimatedTime(`${Math.round(remaining)}s`);
      } else {
        const minutes = Math.floor(remaining / 60);
        const seconds = Math.round(remaining % 60);
        setEstimatedTime(`${minutes}m ${seconds}s`);
      }
    }
  }, [current, total, startTime]);

  return (
    <div className="w-full bg-gradient-to-br from-white to-blue-50/50 rounded-2xl shadow-lg border border-blue-200/60 p-6 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500 backdrop-blur-sm">
      <div className="flex justify-between items-end mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
            <h3 className="text-lg font-bold text-slate-800">Processing Domains</h3>
          </div>
          {currentDomain && (
            <p className="text-sm text-slate-600 ml-5">
              Analyzing: <span className="font-mono font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{currentDomain}</span>
            </p>
          )}
        </div>
        <div className="text-right">
          <div className="text-3xl font-extrabold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            {percentage}%
          </div>
          <div className="text-xs text-slate-500 font-medium">Complete</div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="relative w-full bg-slate-200 rounded-full h-4 overflow-hidden shadow-inner">
        <div
          className="bg-gradient-to-r from-blue-500 via-blue-600 to-purple-600 h-full rounded-full transition-all duration-300 ease-out relative overflow-hidden"
          style={{ width: `${percentage}%` }}
        >
          {/* Animated shimmer effect */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
            style={{
              animation: 'shimmer 2s infinite',
              backgroundSize: '200% 100%'
            }}
          ></div>
        </div>
      </div>

      {/* Stats */}
      <div className="flex justify-between items-center mt-4 text-sm">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 text-slate-600 font-medium">
            <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {current} / {total} domains
          </span>
          {current > 0 && (
            <span className="flex items-center gap-2 text-slate-600 font-medium">
              <svg className="w-4 h-4 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {estimatedTime} remaining
            </span>
          )}
        </div>
        <div className="text-xs text-slate-400">
          {current > 0 && (
            <span className="bg-green-50 text-green-700 px-2 py-1 rounded-full font-medium">
              {((current / ((Date.now() - startTime) / 1000)) * 60).toFixed(1)} domains/min
            </span>
          )}
        </div>
      </div>

      <style>{`
        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
      `}</style>
    </div>
  );
};

export default ProgressBar;
