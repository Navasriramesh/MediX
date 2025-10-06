
import React from 'react';
import type { AnalysisSession, Severity } from '../types';
import { ArrowLeftIcon, ChevronRightIcon, ClipboardListIcon } from './icons';

const SeverityBadge: React.FC<{ severity: Severity }> = ({ severity }) => {
    const config = {
      Low: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300',
      Medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300',
      High: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300',
    };
    return (
        <span className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${config[severity]}`}>
            {severity} Severity
        </span>
    );
};

interface AnalysisHistoryProps {
  history: AnalysisSession[];
  onViewItem: (sessionId: string) => void;
  onBack: () => void;
}

export const AnalysisHistory: React.FC<AnalysisHistoryProps> = ({ history, onViewItem, onBack }) => {
  return (
    <div className="p-4 sm:p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg animate-fade-in">
      <div className="flex items-center mb-6">
        <ClipboardListIcon className="w-8 h-8 text-primary dark:text-secondary"/>
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white ml-3">Analysis History</h2>
      </div>

      {history.length > 0 ? (
        <ul className="space-y-4">
          {history.map(session => (
            <li key={session.id}>
              <button onClick={() => onViewItem(session.id)} className="w-full flex items-center p-4 rounded-lg bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-left shadow-sm">
                <div className="flex-grow">
                  <div className="flex justify-between items-center mb-1.5">
                    <p className="font-semibold text-lg text-primary dark:text-secondary">{session.result.diseaseName}</p>
                    <SeverityBadge severity={session.result.severity} />
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    {new Date(session.date).toLocaleString('en-US', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <ChevronRightIcon className="h-6 w-6 text-slate-400 ml-4 flex-shrink-0" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="text-center py-12">
          <p className="text-slate-500 dark:text-slate-400">You have no previous analysis history.</p>
          <p className="text-sm text-slate-400 dark:text-slate-500">Your reports will appear here after your first analysis.</p>
        </div>
      )}

      <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
        <button onClick={onBack} className="w-full sm:w-auto py-2.5 px-4 flex items-center justify-center gap-2 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-lg shadow-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
          <ArrowLeftIcon className="h-4 w-4" />
          Back to Dashboard
        </button>
      </div>
    </div>
  );
};
