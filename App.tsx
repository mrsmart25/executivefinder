import React, { useState, useCallback, useRef } from 'react';
import InputSection from './components/InputSection';
import ResultCard from './components/ResultCard';
import ResultsTable from './components/ResultsTable';
import ProgressBar from './components/ProgressBar';
import { SearchResult } from './types';
import { findDecisionMaker, clearCache } from './services/gemini';

const App: React.FC = () => {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processedCount, setProcessedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [currentDomain, setCurrentDomain] = useState<string>('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  // Abort controller reference
  const abortRef = useRef(false);

  const handleStop = useCallback(() => {
    abortRef.current = true;
    setIsProcessing(false);
    setCurrentDomain('');
  }, []);

  const handleClearCache = useCallback(() => {
    clearCache();
    alert('Cache cleared successfully!');
  }, []);

  const handleSearch = useCallback(async (domains: string[]) => {
    // Reset stop flag
    abortRef.current = false;

    setIsProcessing(true);
    setTotalCount(domains.length);
    setProcessedCount(0);
    setCurrentDomain('Initializing batch...');

    // Initialize placeholders
    const newResults: SearchResult[] = domains.map(domain => ({
      domain,
      companyName: '',
      description: '',
      decisionMakers: [],
      sources: [],
      status: 'loading'
    }));

    // Prepend new searches to top
    setResults(prev => [...newResults, ...prev]);

    // CONCURRENCY CONTROL
    // Increased to 15 for premium API key to maximize throughput and reduce processing time
    const CONCURRENCY_LIMIT = 15;
    const queue = [...domains];

    const processDomain = async (domain: string) => {
      // Check for stop signal before starting
      if (abortRef.current) return;

      try {
        setCurrentDomain(domain);

        const data = await findDecisionMaker(domain);

        // Check for stop signal before updating state
        if (abortRef.current) return;

        setResults(prev => prev.map(r => {
          if (r.domain === domain) {
            return {
              ...r,
              ...data,
              status: data.status || 'error',
              error: data.error
            } as SearchResult;
          }
          return r;
        }));
      } catch (e) {
        console.error(`Fatal error processing ${domain}`, e);
        if (!abortRef.current) {
          setResults(prev => prev.map(r => {
            if (r.domain === domain) {
              return { ...r, status: 'error', error: 'Application error' };
            }
            return r;
          }));
        }
      } finally {
        if (!abortRef.current) {
          setProcessedCount(prev => prev + 1);
        }
      }
    };

    // Worker pool implementation
    const workers = Array(Math.min(domains.length, CONCURRENCY_LIMIT))
      .fill(null)
      .map(async () => {
        while (queue.length > 0) {
          // Check for stop signal inside the loop
          if (abortRef.current) break;

          const domain = queue.shift();
          if (domain) await processDomain(domain);
        }
      });

    await Promise.all(workers);

    // Only set processing to false if we haven't already stopped
    if (!abortRef.current) {
      setIsProcessing(false);
      setCurrentDomain('');
    }
  }, []);

  const handleExport = () => {
    const headers = ['Domain', 'Company', 'Decision Maker', 'Role', 'Email', 'LinkedIn'];
    const rows = results
      .filter(r => r.status === 'success')
      .flatMap(r => r.decisionMakers.map(p => [
        r.domain,
        r.companyName,
        p.name,
        p.title,
        p.email,
        p.linkedin || ''
      ]));

    const csvContent = "data:text/csv;charset=utf-8,"
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "executive_leads.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleClearResults = () => {
    if (confirm('Are you sure you want to clear all results?')) {
      setResults([]);
    }
  };

  const successCount = results.filter(r => r.status === 'success').length;
  const errorCount = results.filter(r => r.status === 'error').length;

  return (
    <div className="min-h-screen pb-12 bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/30">
      {/* Animated Background Pattern */}
      <div className="fixed inset-0 z-0 opacity-30">
        <div className="absolute inset-0" style={{
          backgroundImage: `radial-gradient(circle at 2px 2px, rgb(148 163 184 / 0.15) 1px, transparent 0)`,
          backgroundSize: '32px 32px'
        }}></div>
      </div>

      {/* Header */}
      <header className="relative z-10 bg-gradient-to-r from-slate-900 via-blue-900 to-purple-900 border-b border-slate-700/50 text-white shadow-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="bg-gradient-to-br from-blue-500 to-purple-600 p-3 rounded-2xl shadow-lg">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
                  ExecutiveFinder
                </h1>
                <p className="text-blue-200 text-sm font-medium mt-1">AI-Powered Decision Maker Discovery</p>
              </div>
            </div>
            <div className="hidden md:flex items-center gap-3">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg">
                <svg className="w-4 h-4 animate-pulse" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                </svg>
                Turbo Mode Active
              </span>
              <button
                onClick={handleClearCache}
                className="px-4 py-2 rounded-xl text-sm font-medium bg-white/10 hover:bg-white/20 backdrop-blur-sm border border-white/20 transition-all"
                title="Clear cached results"
              >
                Clear Cache
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Input Area */}
        <InputSection onSearch={handleSearch} isLoading={isProcessing} onStop={handleStop} />

        {/* Progress Bar */}
        {isProcessing && (
          <ProgressBar
            current={processedCount}
            total={totalCount}
            currentDomain={currentDomain}
          />
        )}

        {/* Stats & Controls */}
        {results.length > 0 && (
          <div className="mb-8 bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200/60 p-6">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              {/* Stats */}
              <div className="flex items-center gap-6">
                <div>
                  <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    Results
                    <span className="text-lg font-normal text-slate-400">({results.length} total)</span>
                  </h2>
                </div>
                <div className="flex gap-4">
                  <div className="px-4 py-2 bg-green-50 border border-green-200 rounded-lg">
                    <div className="text-xs text-green-600 font-medium">Successful</div>
                    <div className="text-xl font-bold text-green-700">{successCount}</div>
                  </div>
                  {errorCount > 0 && (
                    <div className="px-4 py-2 bg-red-50 border border-red-200 rounded-lg">
                      <div className="text-xs text-red-600 font-medium">Errors</div>
                      <div className="text-xl font-bold text-red-700">{errorCount}</div>
                    </div>
                  )}
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-3 flex-wrap">
                {/* View Mode Toggle */}
                <div className="flex bg-slate-100 rounded-xl p-1.5 shadow-inner">
                  <button
                    onClick={() => setViewMode('cards')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${viewMode === 'cards' ? 'bg-white text-blue-600 shadow-md' : 'text-slate-500 hover:text-slate-700'
                      }`}
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                      </svg>
                      Cards
                    </span>
                  </button>
                  <button
                    onClick={() => setViewMode('table')}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${viewMode === 'table' ? 'bg-white text-blue-600 shadow-md' : 'text-slate-500 hover:text-slate-700'
                      }`}
                  >
                    <span className="flex items-center gap-2">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                      </svg>
                      Table
                    </span>
                  </button>
                </div>

                {/* Export Button */}
                <button
                  onClick={handleExport}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 rounded-xl text-sm font-semibold text-white shadow-lg hover:shadow-xl transition-all active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                  </svg>
                  Export CSV
                </button>

                {/* Clear Results Button */}
                <button
                  onClick={handleClearResults}
                  className="flex items-center gap-2 px-5 py-2.5 bg-white border-2 border-slate-200 hover:border-red-300 hover:bg-red-50 rounded-xl text-sm font-semibold text-slate-700 hover:text-red-600 shadow-sm hover:shadow-md transition-all active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Clear All
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Results View */}
        <div className="space-y-6">
          {viewMode === 'cards' ? (
            <div className="grid grid-cols-1 gap-6">
              {results.map((result, idx) => (
                <ResultCard key={`${result.domain}-${idx}`} result={result} />
              ))}
            </div>
          ) : (
            <ResultsTable results={results} />
          )}

          {results.length === 0 && !isProcessing && (
            <div className="text-center py-24 bg-white/80 backdrop-blur-sm rounded-2xl border-2 border-dashed border-slate-300 shadow-lg">
              <div className="w-20 h-20 mx-auto mb-6 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center">
                <svg className="w-10 h-10 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">Ready to Find Decision Makers</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Enter domains manually, upload a CSV file, or connect your Google Sheet to discover key contacts and decision makers.
              </p>
            </div>
          )}
        </div>

      </main>

      {/* Footer */}
      <footer className="relative z-10 mt-12 text-center text-sm text-slate-500 pb-6">
        <p className="font-medium">
          Powered by <span className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent font-bold">Gemini AI</span>
        </p>
      </footer>
    </div>
  );
};

export default App;
