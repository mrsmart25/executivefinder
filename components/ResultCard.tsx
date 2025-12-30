import React from 'react';
import { SearchResult } from '../types';

interface ResultCardProps {
  result: SearchResult;
}

const ResultCard: React.FC<ResultCardProps> = ({ result }) => {
  if (result.status === 'loading') {
    return (
      <div className="bg-white rounded-lg border border-slate-200 p-6 animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/4 mb-4"></div>
        <div className="h-3 bg-slate-100 rounded w-3/4 mb-6"></div>
        <div className="space-y-3">
          <div className="h-12 bg-slate-100 rounded"></div>
          <div className="h-12 bg-slate-100 rounded"></div>
        </div>
      </div>
    );
  }

  if (result.status === 'error') {
    return (
      <div className="bg-red-50 rounded-lg border border-red-100 p-6">
        <div className="flex items-center text-red-800 font-semibold mb-2">
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Error processing {result.domain}
        </div>
        <p className="text-red-600 text-sm">{result.error}</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex justify-between items-start">
        <div>
          <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <img 
              src={`https://www.google.com/s2/favicons?domain=${result.domain}&sz=32`} 
              alt="favicon" 
              className="w-5 h-5 rounded-sm"
              onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
            {result.companyName || result.domain}
          </h3>
          <a href={`https://${result.domain}`} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-500 hover:underline">
            {result.domain}
          </a>
        </div>
        <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">
          {result.decisionMakers.length} Found
        </span>
      </div>
      
      <div className="p-6">
        <p className="text-slate-600 text-sm mb-6 line-clamp-2">{result.description}</p>

        <div className="space-y-4">
          {result.decisionMakers.map((person, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 rounded-lg border border-slate-100 bg-slate-50/50 hover:bg-blue-50/30 transition-colors">
              <div className="mb-2 sm:mb-0">
                <p className="font-semibold text-slate-900">{person.name}</p>
                <p className="text-xs text-slate-500 uppercase tracking-wide font-medium">{person.title}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                 <div className="flex items-center gap-2">
                   <span className="text-sm font-mono text-slate-700 bg-white border border-slate-200 px-2 py-1 rounded select-all">
                      {person.email}
                   </span>
                   <button 
                    onClick={() => navigator.clipboard.writeText(person.email)}
                    className="text-slate-400 hover:text-blue-500"
                    title="Copy Email"
                   >
                     <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                   </button>
                 </div>
                 {person.linkedin && (
                   <a href={person.linkedin} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-600 hover:underline flex items-center gap-1">
                     LinkedIn 
                     <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path></svg>
                   </a>
                 )}
              </div>
            </div>
          ))}
        </div>

        {result.sources.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
                <p className="text-xs text-slate-400 mb-2">Sources:</p>
                <div className="flex flex-wrap gap-2">
                    {result.sources.slice(0, 3).map((source, i) => (
                        <a key={i} href={source.uri} target="_blank" rel="noopener noreferrer" className="text-xs text-blue-400 hover:text-blue-600 truncate max-w-[200px]">
                            {source.title || source.uri}
                        </a>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};

export default ResultCard;
