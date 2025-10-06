
import React from 'react';
import type { PatientData, Symptom, AIResponse } from '../types';
import { Severity } from '../types';
import { CheckCircleIcon, ExclamationCircleIcon, ShieldExclamationIcon, DownloadIcon, PlusCircleIcon, XCircleIcon } from './icons';

interface SeverityResultProps {
  patientData: PatientData;
  symptoms: Symptom[];
  result: AIResponse;
  onReset: () => void;
  onGenerateReport: () => void;
}

const severityConfig = {
  [Severity.Low]: {
    title: "Low Severity",
    Icon: CheckCircleIcon,
    containerClasses: "bg-green-50 dark:bg-green-900/20 border-green-400 dark:border-green-600",
    iconClasses: "text-green-500",
    textClasses: "text-green-800 dark:text-green-300",
    buttonClasses: "bg-green-600 hover:bg-green-700 focus:ring-green-500"
  },
  [Severity.Medium]: {
    title: "Medium Severity",
    Icon: ExclamationCircleIcon,
    containerClasses: "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-400 dark:border-yellow-600",
    iconClasses: "text-yellow-500",
    textClasses: "text-yellow-800 dark:text-yellow-300",
    buttonClasses: "bg-yellow-600 hover:bg-yellow-700 focus:ring-yellow-500"
  },
  // FIX: Changed `Severity.Critical` to `Severity.High` to match the enum definition in types.ts.
  [Severity.High]: {
    title: "High Severity",
    Icon: ShieldExclamationIcon,
    containerClasses: "bg-red-50 dark:bg-red-900/20 border-red-400 dark:border-red-600",
    iconClasses: "text-red-500",
    textClasses: "text-red-800 dark:text-red-300",
    buttonClasses: "bg-red-600 hover:bg-red-700 focus:ring-red-500"
  }
};

export const SeverityResult: React.FC<SeverityResultProps> = ({ patientData, symptoms, result, onReset, onGenerateReport }) => {
  const config = severityConfig[result.severity];

  return (
    <div className="p-4 sm:p-6 bg-white dark:bg-slate-800 rounded-lg shadow-lg animate-fade-in space-y-6">
      <h2 className="text-2xl font-bold text-primary dark:text-secondary mb-4 text-center">Analysis Result</h2>

      <div className={`p-4 rounded-lg border ${config.containerClasses}`}>
        <div className="flex items-center">
          <config.Icon className={`h-10 w-10 mr-4 ${config.iconClasses}`} />
          <div>
            <h3 className={`text-xl font-bold ${config.textClasses}`}>{config.title}</h3>
            <p className={`mt-1 text-md font-semibold ${config.textClasses}`}>{result.nextSteps}</p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <InfoCard title="Possible Condition">
          <p className="text-gray-600 dark:text-gray-300">{result.conditionExplanation}</p>
        </InfoCard>

        {result.severity === Severity.Low && result.medicineSuggestions.length > 0 && (
          <InfoCard title="Medicine Suggestions">
            <ul className="list-disc list-inside space-y-1 text-gray-600 dark:text-gray-300">
              {result.medicineSuggestions.map((med, index) => <li key={index}>{med}</li>)}
            </ul>
          </InfoCard>
        )}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <InfoCard title="Do's" icon={<PlusCircleIcon className="h-6 w-6 text-green-500" />}>
                <ul className="space-y-2">
                    {result.dos.map((item, index) => (
                        <li key={index} className="flex items-start">
                            <CheckCircleIcon className="h-5 w-5 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                            <span className="text-gray-600 dark:text-gray-300">{item}</span>
                        </li>
                    ))}
                </ul>
            </InfoCard>
            <InfoCard title="Don'ts" icon={<XCircleIcon className="h-6 w-6 text-red-500" />}>
                <ul className="space-y-2">
                    {result.donts.map((item, index) => (
                        <li key={index} className="flex items-start">
                             <XCircleIcon className="h-5 w-5 text-red-500 mr-2 mt-0.5 flex-shrink-0" />
                            <span className="text-gray-600 dark:text-gray-300">{item}</span>
                        </li>
                    ))}
                </ul>
            </InfoCard>
        </div>

        <InfoCard title="Prevention Guidance">
          <p className="text-gray-600 dark:text-gray-300">{result.preventionGuidance}</p>
        </InfoCard>
      </div>

      <div className="pt-4 flex flex-col sm:flex-row gap-4">
        <button onClick={onGenerateReport} className="w-full flex-1 inline-flex items-center justify-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-secondary hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary">
          <DownloadIcon className="h-5 w-5 mr-2" />
          Download Report
        </button>
        <button onClick={onReset} className="w-full flex-1 inline-flex items-center justify-center px-4 py-2 border border-gray-300 dark:border-slate-600 text-sm font-medium rounded-md shadow-sm text-gray-700 dark:text-gray-200 bg-white dark:bg-slate-700 hover:bg-gray-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
          Start New Analysis
        </button>
      </div>
    </div>
  );
};

const InfoCard: React.FC<{title: string, icon?: React.ReactNode, children: React.ReactNode}> = ({ title, icon, children }) => (
    <div className="bg-slate-50 dark:bg-slate-700/50 p-4 rounded-lg border border-slate-200 dark:border-slate-600">
        <div className="flex items-center mb-3">
            {icon}
            <h4 className={`text-lg font-semibold text-gray-800 dark:text-white ${icon ? 'ml-2' : ''}`}>{title}</h4>
        </div>
        {children}
    </div>
);
