import React, { useState, useRef, useEffect } from 'react';
import Papa from 'papaparse';
import {
  initializeGoogleAPI,
  initializeGIS,
  extractSpreadsheetId,
  fetchDomainsFromSheet,
} from '../services/googleSheets';

interface InputSectionProps {
  onSearch: (domains: string[]) => void;
  isLoading: boolean;
  onStop: () => void;
}

const InputSection: React.FC<InputSectionProps> = ({ onSearch, isLoading, onStop }) => {
  const [mode, setMode] = useState<'text' | 'csv' | 'sheets'>('text');
  const [input, setInput] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvStats, setCsvStats] = useState<{ count: number; column: string } | null>(null);
  const [sheetsUrl, setSheetsUrl] = useState('');
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const [googleApiReady, setGoogleApiReady] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize Google API on component mount
  useEffect(() => {
    const loadGoogleAPI = async () => {
      try {
        await initializeGoogleAPI();
        await initializeGIS();
        setGoogleApiReady(true);
      } catch (error) {
        console.error('Failed to initialize Google API:', error);
      }
    };

    // Only load if in browser environment
    if (typeof window !== 'undefined') {
      loadGoogleAPI();
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'text') {
      if (!input.trim()) return;
      const domains = input
        .split(/[\n,]+/)
        .map(d => d.trim())
        .filter(d => d.length > 0 && d.includes('.'));

      if (domains.length > 0) {
        onSearch(domains);
        setInput(''); // Clear input after submission
      }
    } else if (mode === 'csv') {
      if (!csvFile) return;
      parseAndSearch();
    } else if (mode === 'sheets') {
      handleSheetsImport();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setCsvFile(file);
      // Preview parse to show stats
      Papa.parse(file, {
        header: true,
        preview: 5,
        complete: (results) => {
          const headers = results.meta.fields || [];
          const domainCol = headers.find(h =>
            ['domain', 'website', 'url', 'web', 'company_url', 'homepage'].includes(h.toLowerCase())
          ) || headers[0];

          if (domainCol) {
            setCsvStats({ count: 0, column: domainCol });
          }
        }
      });
    }
  };

  const parseAndSearch = () => {
    if (!csvFile) return;

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields || [];
        const domainCol = headers.find(h =>
          ['domain', 'website', 'url', 'web', 'company_url', 'homepage'].includes(h.toLowerCase())
        ) || headers[0];

        if (!domainCol) {
          alert("Could not find a valid column in CSV");
          return;
        }

        const domains = results.data
          .map((row: any) => row[domainCol])
          .filter((d: any) => typeof d === 'string' && d.includes('.'))
          .map((d: string) => d.trim());

        const uniqueDomains = Array.from(new Set(domains));

        if (uniqueDomains.length > 0) {
          onSearch(uniqueDomains);
          setCsvFile(null); // Clear file after submission
          setCsvStats(null);
          if (fileInputRef.current) {
            fileInputRef.current.value = '';
          }
        } else {
          alert("No valid domains found in the selected column.");
        }
      },
      error: (err) => {
        console.error("CSV Parse Error", err);
        alert("Failed to parse CSV file.");
      }
    });
  };

  const handleSheetsImport = async () => {
    if (!sheetsUrl.trim()) return;

    setSheetsLoading(true);
    try {
      const spreadsheetId = extractSpreadsheetId(sheetsUrl);
      if (!spreadsheetId) {
        alert('Invalid Google Sheets URL. Please paste the full URL or spreadsheet ID.');
        setSheetsLoading(false);
        return;
      }

      const domains = await fetchDomainsFromSheet(spreadsheetId);

      if (domains.length > 0) {
        onSearch(domains);
        setSheetsUrl(''); // Clear input after submission
      } else {
        alert('No valid domains found in the Google Sheet');
      }
    } catch (error: any) {
      console.error('Error importing from Google Sheets:', error);
      alert(error.message || 'Failed to import from Google Sheets. Make sure the sheet is publicly accessible or you have permission.');
    } finally {
      setSheetsLoading(false);
    }
  };

  const getDomainCount = () => {
    if (mode === 'text') {
      return input.split(/[\n,]+/).filter(d => d.trim()).length;
    }
    return 0;
  };

  return (
    <div className="bg-gradient-to-br from-white to-slate-50 rounded-2xl shadow-lg border border-slate-200/60 p-8 mb-8 backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Find Decision Makers
          </h2>
          <p className="text-slate-500 text-sm mt-1">Import domains and discover key contacts instantly</p>
        </div>

        {/* Mode Selector */}
        <div className="flex bg-slate-100/80 rounded-xl p-1.5 shadow-inner">
          <button
            onClick={() => setMode('text')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
              mode === 'text'
                ? 'bg-white text-blue-600 shadow-md scale-105'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Manual
            </span>
          </button>
          <button
            onClick={() => setMode('csv')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
              mode === 'csv'
                ? 'bg-white text-blue-600 shadow-md scale-105'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              CSV
            </span>
          </button>
          <button
            onClick={() => setMode('sheets')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
              mode === 'sheets'
                ? 'bg-white text-blue-600 shadow-md scale-105'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              Sheets
            </span>
          </button>
        </div>
      </div>

      {/* Input Forms */}
      <form onSubmit={handleSubmit}>
        {mode === 'text' && (
          <div className="mb-6">
            <label htmlFor="domains" className="block text-sm font-semibold text-slate-700 mb-3">
              Enter Domains
              <span className="text-slate-400 font-normal ml-2">(one per line or comma-separated)</span>
            </label>
            <textarea
              id="domains"
              className="w-full h-40 p-4 rounded-xl border-2 border-slate-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 outline-none transition-all font-mono text-sm bg-white shadow-sm resize-none"
              placeholder="example.com&#10;openai.com&#10;stripe.com&#10;vercel.com"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isLoading}
            />
            <div className="flex items-center justify-between mt-3">
              <div className="text-sm text-slate-500">
                <span className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-medium">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                  {getDomainCount()} {getDomainCount() === 1 ? 'domain' : 'domains'} detected
                </span>
              </div>
            </div>
          </div>
        )}

        {mode === 'csv' && (
          <div className="mb-6">
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Upload CSV File
              <span className="text-slate-400 font-normal ml-2">(should contain a domain column)</span>
            </label>
            <div
              onClick={() => !isLoading && fileInputRef.current?.click()}
              className={`group border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all duration-300 ${
                csvFile
                  ? 'border-blue-400 bg-gradient-to-br from-blue-50 to-purple-50 shadow-md'
                  : 'border-slate-300 hover:border-blue-400 hover:bg-slate-50 hover:shadow-md'
              } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <input
                type="file"
                ref={fileInputRef}
                accept=".csv"
                className="hidden"
                onChange={handleFileChange}
                disabled={isLoading}
              />
              {csvFile ? (
                <div className="animate-in fade-in duration-300">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                    <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                  </div>
                  <p className="font-semibold text-slate-800 text-lg">{csvFile.name}</p>
                  <p className="text-sm text-slate-500 mt-2">
                    {(csvFile.size / 1024).toFixed(1)} KB
                  </p>
                  {csvStats && (
                    <div className="mt-4 inline-flex items-center gap-2 bg-white border border-blue-200 text-blue-700 text-sm px-4 py-2 rounded-lg shadow-sm">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                      Target Column: <span className="font-bold">{csvStats.column}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="animate-in fade-in duration-300">
                  <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-slate-100 group-hover:bg-blue-100 flex items-center justify-center transition-colors">
                    <svg className="w-8 h-8 text-slate-400 group-hover:text-blue-500 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                  </div>
                  <p className="font-semibold text-slate-700 group-hover:text-blue-600 transition-colors">Click to upload CSV</p>
                  <p className="text-xs text-slate-400 mt-2">Supports columns: domain, website, url, company_url</p>
                </div>
              )}
            </div>
          </div>
        )}

        {mode === 'sheets' && (
          <div className="mb-6">
            <label htmlFor="sheetsUrl" className="block text-sm font-semibold text-slate-700 mb-3">
              Google Sheets URL or ID
              <span className="text-slate-400 font-normal ml-2">(sheet must be publicly accessible)</span>
            </label>
            <div className="relative">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M3 14h18m-9-4v8m-7 0h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
              </div>
              <input
                id="sheetsUrl"
                type="text"
                className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-slate-200 focus:border-green-500 focus:ring-4 focus:ring-green-100 outline-none transition-all text-sm bg-white shadow-sm"
                placeholder="https://docs.google.com/spreadsheets/d/1ABC..."
                value={sheetsUrl}
                onChange={(e) => setSheetsUrl(e.target.value)}
                disabled={isLoading || sheetsLoading}
              />
            </div>
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex gap-3">
                <svg className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div className="text-sm text-green-800">
                  <p className="font-semibold mb-1">Quick Setup:</p>
                  <ol className="list-decimal list-inside space-y-1 text-xs">
                    <li>Make sure your Google Sheet is publicly accessible (Share → Anyone with link can view)</li>
                    <li>Paste the full URL or just the spreadsheet ID</li>
                    <li>Sheet should have a column named "domain", "website", or similar</li>
                  </ol>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 mt-8">
          {isLoading && (
            <button
              type="button"
              onClick={onStop}
              className="px-6 py-3 rounded-xl border-2 border-red-200 text-red-600 font-semibold bg-red-50 hover:bg-red-100 hover:border-red-300 transition-all shadow-sm hover:shadow-md active:scale-95"
            >
              <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
                Stop Processing
              </span>
            </button>
          )}
          <button
            type="submit"
            disabled={
              isLoading ||
              sheetsLoading ||
              (mode === 'text' && !input.trim()) ||
              (mode === 'csv' && !csvFile) ||
              (mode === 'sheets' && !sheetsUrl.trim())
            }
            className={`px-8 py-3 rounded-xl text-white font-semibold transition-all shadow-lg hover:shadow-xl active:scale-95 ${
              isLoading ||
              sheetsLoading ||
              (mode === 'text' && !input.trim()) ||
              (mode === 'csv' && !csvFile) ||
              (mode === 'sheets' && !sheetsUrl.trim())
                ? 'bg-slate-400 cursor-not-allowed shadow-none'
                : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700'
            }`}
          >
            {isLoading || sheetsLoading ? (
              <span className="flex items-center gap-3">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                {sheetsLoading ? 'Importing from Sheets...' : 'Processing Batch...'}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Find Decision Makers
              </span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default InputSection;
