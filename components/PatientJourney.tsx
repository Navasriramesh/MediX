
import React from 'react';
import { CheckCircleIcon } from './icons';

export type JourneyStage = 'DASHBOARD' | 'PATIENT_PROFILE' | 'PATIENT_MEDICAL_PROFILE' | 'REGISTER' | 'RESULT' | 'CONSULT';

interface PatientJourneyProps {
  currentStage: JourneyStage;
}

// FIX: Corrected the stage ID to 'RESULT' to align with the JourneyStage type and removed an erroneous .map() call.
const stages: { id: JourneyStage; name: string }[] = [
  { id: 'DASHBOARD', name: 'Dashboard' },
  { id: 'PATIENT_PROFILE', name: 'Patient Info' },
  { id: 'PATIENT_MEDICAL_PROFILE', name: 'Medical Info' },
  { id: 'REGISTER', name: 'Symptom Intake' },
  { id: 'RESULT', name: 'AI Analysis' },
  { id: 'CONSULT', name: 'Consult AI' },
];


export const PatientJourney: React.FC<PatientJourneyProps> = ({ currentStage }) => {
    const stageIds: JourneyStage[] = ['DASHBOARD', 'PATIENT_PROFILE', 'PATIENT_MEDICAL_PROFILE', 'REGISTER', 'RESULT', 'CONSULT'];
    const currentStageIndex = stageIds.indexOf(currentStage);

    return (
        <div className="w-full py-4 sm:py-6">
            <nav aria-label="Progress">
                <ol role="list" className="flex items-center justify-center">
                    {stages.map((stage, stageIdx) => (
                        <li key={stage.name} className={`relative ${stageIdx !== stages.length - 1 ? 'pr-8 sm:pr-16' : ''}`}>
                            {stageIdx < currentStageIndex ? (
                                <>
                                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                        <div className="h-0.5 w-full bg-primary" />
                                    </div>
                                    <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-primary hover:bg-primary-dark transition-colors">
                                        <CheckCircleIcon className="h-5 w-5 text-white" aria-hidden="true" />
                                        <span className="sr-only">{stage.name}</span>
                                    </div>
                                </>
                            ) : stageIdx === currentStageIndex ? (
                                <>
                                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                        <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-700" />
                                    </div>
                                    <div className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-primary bg-white dark:bg-slate-800">
                                        <span className="h-2.5 w-2.5 rounded-full bg-primary" aria-hidden="true" />
                                        <span className="sr-only">{stage.name}</span>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                                        <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-700" />
                                    </div>

                                    <div className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-slate-400 transition-colors">
                                        <span className="sr-only">{stage.name}</span>
                                    </div>
                                </>
                            )}
                             <p className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-xs font-medium text-center w-24 text-slate-600 dark:text-slate-300">{stage.name}</p>
                        </li>
                    ))}
                </ol>
            </nav>
        </div>
    );
};
