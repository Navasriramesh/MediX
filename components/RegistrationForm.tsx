import React, { useState, useEffect, useRef } from 'react';
import type { Symptom, SymptomDetail, User } from '../types';
import { CATEGORIZED_SYMPTOMS, ALL_SYMPTOMS, SYMPTOM_OCCURRENCES } from '../constants';
import { XCircleIcon, MicrophoneIcon, StopIcon } from './icons';

interface SymptomFormProps {
  user: User;
  onSubmit: (symptoms: SymptomDetail[]) => void;
  isLoading: boolean;
  initialSymptoms: SymptomDetail[] | null;
  onBack: () => void;
}

const TOTAL_STEPS = 2;

const initialErrors = {
    symptoms: '', symptomDetails: ''
};

const defaultSymptomDetail = { duration: '', occurrence: '' as const, severity: 'Mild' as const, notes: '' };

export const RegistrationForm: React.FC<SymptomFormProps> = ({ user, onSubmit, isLoading, initialSymptoms, onBack }) => {
  const [step, setStep] = useState(1);
  const [selectedSymptoms, setSelectedSymptoms] = useState<Set<Symptom>>(() => new Set(initialSymptoms?.map(s => s.name) || []));
  const [symptomDetails, setSymptomDetails] = useState<Record<Symptom, Omit<SymptomDetail, 'name'>>>(() =>
    (initialSymptoms || []).reduce((acc, s) => {
      acc[s.name] = { duration: s.duration, occurrence: s.occurrence, severity: s.severity, notes: s.notes };
      return acc;
    }, {} as Record<Symptom, Omit<SymptomDetail, 'name'>>)
  );

  const [otherSymptom, setOtherSymptom] = useState('');
  const [errors, setErrors] = useState(initialErrors);
  
  // --- Voice Input State & Refs ---
  type ListeningField = { type: 'symptomDetail'; id: Symptom; key: keyof Omit<SymptomDetail, 'name'> } |
                        { type: 'otherSymptom' };
  
  const [listeningField, setListeningField] = useState<ListeningField | null>(null);
  
  // @ts-ignore
  const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognitionRef = useRef<any | null>(SpeechRecognitionAPI ? new SpeechRecognitionAPI() : null);
  
  const langCodeMap: { [key: string]: string } = {
      'English': 'en-US', 'Tamil': 'ta-IN', 'Hindi': 'hi-IN', 'Telugu': 'te-IN',
      'Malayalam': 'ml-IN', 'Kannada': 'kn-IN', 'Bengali': 'bn-IN', 'Marathi': 'mr-IN',
      'Spanish': 'es-ES', 'French': 'fr-FR', 'German': 'de-DE', 'Mandarin': 'cmn-Hans-CN', 'Arabic': 'ar-SA'
  };

  useEffect(() => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      console.warn("Speech recognition is not supported by this browser.");
      return;
    }

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = langCodeMap[user.language] || 'en-US';

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');

      if (listeningField) {
        const { type, key, id } = listeningField as any;
        if (type === 'symptomDetail' && id) {
            setSymptomDetails(prev => ({ ...prev, [id]: { ...(prev[id] || defaultSymptomDetail), [key]: transcript } }));
        } else if (type === 'otherSymptom') {
            setOtherSymptom(transcript);
        }
      }
    };

    recognition.onend = () => setListeningField(null);
    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error);
      setListeningField(null);
    };

    return () => {
      recognition.stop();
    };
  }, [user.language, listeningField]);

  const handleListenToggle = (field: ListeningField) => {
    const recognition = recognitionRef.current;
    if (!recognition) return;

    if (listeningField && JSON.stringify(listeningField) === JSON.stringify(field)) {
      recognition.stop();
    } else {
      if (listeningField) recognition.stop();
      setListeningField(field);
      recognition.start();
    }
  };

  const VoiceInputButton = ({ field }: { field: ListeningField }) => {
    if (!recognitionRef.current) return null;
    const isListening = listeningField && JSON.stringify(listeningField) === JSON.stringify(field);

    return (
      <button
        type="button"
        onClick={() => handleListenToggle(field)}
        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-primary z-10 p-1"
        aria-label={isListening ? 'Stop voice input' : 'Start voice input for this field'}
      >
        {isListening ? (
          <StopIcon className="h-5 w-5 text-red-500 animate-pulse" />
        ) : (
          <MicrophoneIcon className="h-5 w-5" />
        )}
      </button>
    );
  };
  // --- End Voice Input ---

  useEffect(() => {
    const newDetails = { ...symptomDetails };
    let detailsChanged = false;
    for (const symptom of selectedSymptoms) {
      if (!newDetails[symptom]) {
        newDetails[symptom] = defaultSymptomDetail;
        detailsChanged = true;
      }
    }
    if(detailsChanged) setSymptomDetails(newDetails);
  }, [selectedSymptoms, symptomDetails]);


  const customSymptoms = Array.from(selectedSymptoms).filter(s => !ALL_SYMPTOMS.includes(s as Symptom));

  const handleSymptomChange = (symptom: Symptom) => {
    if (errors.symptoms) setErrors(prev => ({ ...prev, symptoms: '' }));
    setSelectedSymptoms(prev => {
      const newSet = new Set(prev);
      if (newSet.has(symptom)) {
        newSet.delete(symptom);
      } else {
        newSet.add(symptom);
      }
      return newSet;
    });
  };

  const handleAddOtherSymptom = () => {
    const trimmedSymptom = otherSymptom.trim();
    if (trimmedSymptom) {
        if (errors.symptoms) setErrors(prev => ({ ...prev, symptoms: '' }));
        setSelectedSymptoms(prev => {
            const newSet = new Set(prev);
            newSet.add(trimmedSymptom);
            return newSet;
        });
        setOtherSymptom('');
    }
  };
  
  const handleDetailChange = (symptom: Symptom, field: keyof Omit<SymptomDetail, 'name'>, value: string) => {
    setSymptomDetails(prev => ({
      ...prev,
      [symptom]: { ...prev[symptom], [field]: value }
    }));
    if (errors.symptomDetails) setErrors(p => ({...p, symptomDetails: ''}));
  };

  const validateStep = (currentStep: number) => {
    const newErrors = { ...initialErrors };
    let isValid = true;
    
    if (currentStep === 1) {
      if (selectedSymptoms.size === 0) { 
          newErrors.symptoms = 'Please select or add at least one symptom.'; 
          isValid = false; 
      }
    }

    if (currentStep === 2) {
      for (const symptom of selectedSymptoms) {
        const details = symptomDetails[symptom];
        if (!details?.duration?.trim()) {
          newErrors.symptomDetails = `Please provide the duration for "${symptom}".`;
          isValid = false;
          break;
        }
        if (!details?.severity) {
            newErrors.symptomDetails = `Please select a severity for "${symptom}".`;
            isValid = false;
            break;
        }
      }
    }

    setErrors(newErrors);
    return isValid;
};


  const handleNext = () => {
    if (validateStep(step)) {
      setStep(prev => prev + 1);
    }
  };

  const handleBack = () => {
    setErrors(initialErrors);
    setStep(prev => prev - 1);
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep(2)) return;
    
    const finalSymptomDetails: SymptomDetail[] = Array.from(selectedSymptoms).map(name => ({
      name,
      ...symptomDetails[name]
    }));

    onSubmit(finalSymptomDetails);
  };
  
  const inputClass = "mt-1 block w-full px-4 py-3 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 sm:text-sm";
  const textareaClass = `${inputClass} focus:ring-primary focus:border-primary`;
  const voiceInputClass = "pr-12";

  return (
    <div className="p-4 sm:p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg animate-fade-in">
      <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2 text-center">Symptom Analysis Intake</h2>
      <p className="text-center text-sm text-slate-500 dark:text-slate-400 mb-6 sm:mb-8">
        Step {step} of {TOTAL_STEPS}: {step === 1 ? "Select Symptoms" : "Describe Symptoms"}
      </p>
      
      <div className="w-full bg-slate-200 rounded-full h-2.5 dark:bg-slate-700 mb-8 sm:mb-10">
        <div className="bg-primary h-2.5 rounded-full" style={{ width: `${(step / TOTAL_STEPS) * 100}%`, transition: 'width 0.3s ease-in-out' }}></div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {step === 1 && (
            <fieldset className="animate-fade-in">
              <legend className="text-xl font-medium text-slate-900 dark:text-white">Select Your Symptoms</legend>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-6">Choose all symptoms you are currently experiencing. You will add details on the next page.</p>
              <div className="space-y-4">
                  {CATEGORIZED_SYMPTOMS.map(({ category, symptoms }) => (
                    <div key={category}>
                        <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200 mb-2">{category}</h4>
                        <div className="flex flex-wrap gap-3">
                        {symptoms.map((symptom) => (
                          <label key={symptom} className={`flex items-center space-x-3 p-3 rounded-lg border cursor-pointer transition-all duration-200 ${selectedSymptoms.has(symptom) ? 'bg-primary/10 border-primary dark:bg-secondary/20 dark:border-secondary' : 'bg-slate-50 dark:bg-slate-700/50 border-slate-200 dark:border-slate-600 hover:border-primary/50'}`}>
                            <input type="checkbox" checked={selectedSymptoms.has(symptom)} onChange={() => handleSymptomChange(symptom)} className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary" />
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">{symptom}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  ))}
              </div>
                <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
                    <h4 className="text-md font-semibold text-slate-800 dark:text-slate-200">Other Symptom</h4>
                     <div className="flex items-center gap-2 mt-3">
                        <div className="relative flex-grow">
                            <input type="text" value={otherSymptom} onChange={(e) => setOtherSymptom(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddOtherSymptom(); } }} placeholder="e.g., Joint Pain" className={`${inputClass} w-full !mt-0 ${voiceInputClass}`} />
                            <VoiceInputButton field={{ type: 'otherSymptom' }} />
                        </div>
                        <button type="button" onClick={handleAddOtherSymptom} className="py-3 px-4 rounded-lg text-sm font-medium text-white bg-secondary hover:bg-secondary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-secondary">Add</button>
                    </div>
                    {customSymptoms.length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">{customSymptoms.map(symptom => (
                            <div key={symptom} className="flex items-center bg-primary/10 text-primary-dark dark:bg-secondary/20 dark:text-secondary-light text-sm font-medium pl-3 pr-2 py-1.5 rounded-full"><span>{symptom}</span><button type="button" onClick={() => handleSymptomChange(symptom as Symptom)} className="ml-2 text-primary/70 hover:text-primary dark:text-secondary/70 dark:hover:text-secondary" aria-label={`Remove ${symptom}`}><XCircleIcon className="h-4 w-4" /></button></div> ))}</div>)}
                </div>
              {errors.symptoms && <p className="text-red-500 text-sm text-center font-medium mt-4">{errors.symptoms}</p>}
            </fieldset>
        )}
        {step === 2 && (
            <fieldset className="animate-fade-in">
                <legend className="text-xl font-medium text-slate-900 dark:text-white">Describe Your Symptoms</legend>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 mb-6">Please provide more details for each symptom you selected.</p>
                {selectedSymptoms.size > 0 ? (
                    <div className="space-y-6">
                      {Array.from(selectedSymptoms).map((symptom: Symptom) => (
                        <div key={symptom} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                          <h4 className="font-semibold text-lg text-primary dark:text-secondary">{symptom}</h4>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
                            <div>
                              <label htmlFor={`duration-${symptom}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Duration <span className="text-red-500">*</span></label>
                              <div className="relative">
                                  <input type="text" id={`duration-${symptom}`} value={symptomDetails[symptom]?.duration || ''} onChange={(e) => handleDetailChange(symptom, 'duration', e.target.value)} placeholder="e.g., 3 days" className={`${inputClass} focus:ring-primary focus:border-primary ${voiceInputClass}`} required />
                                  <VoiceInputButton field={{ type: 'symptomDetail', id: symptom, key: 'duration' }} />
                              </div>
                            </div>
                            <div>
                                <label htmlFor={`severity-${symptom}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Severity <span className="text-red-500">*</span></label>
                                <select id={`severity-${symptom}`} value={symptomDetails[symptom]?.severity || 'Mild'} onChange={(e) => handleDetailChange(symptom, 'severity', e.target.value as 'Mild'|'Moderate'|'Severe')} className={`${inputClass} focus:ring-primary focus:border-primary`}>
                                    <option>Mild</option><option>Moderate</option><option>Severe</option>
                                </select>
                            </div>
                            <div className="md:col-span-2">
                              <label htmlFor={`occurrence-${symptom}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Occurrence</label>
                              <select id={`occurrence-${symptom}`} value={symptomDetails[symptom]?.occurrence || ''} onChange={(e) => handleDetailChange(symptom, 'occurrence', e.target.value as any)} className={`${inputClass} focus:ring-primary focus:border-primary`}>
                                <option value="">Select when it occurs... (Optional)</option>
                                {SYMPTOM_OCCURRENCES.map(o => <option key={o} value={o}>{o}</option>)}
                              </select>
                            </div>
                            <div className="md:col-span-2">
                              <label htmlFor={`notes-${symptom}`} className="block text-sm font-medium text-slate-700 dark:text-slate-300">Additional Notes</label>
                              <div className="relative">
                                <textarea id={`notes-${symptom}`} value={symptomDetails[symptom]?.notes || ''} onChange={(e) => handleDetailChange(symptom, 'notes', e.target.value)} placeholder={`e.g., For Cough: Is it dry or wet? For Headache: Is it triggered by stress? (Optional)`} rows={2} className={`${textareaClass} ${voiceInputClass}`}></textarea>
                                <VoiceInputButton field={{ type: 'symptomDetail', id: symptom, key: 'notes' }} />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                ) : (
                    <p className="text-center text-slate-500 dark:text-slate-400 py-8">Please go back and select at least one symptom.</p>
                )}
                {errors.symptomDetails && <p className="text-red-500 text-sm text-center font-medium mt-4">{errors.symptomDetails}</p>}
            </fieldset>
        )}

        <div className="pt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
            {step === 1 && (
                <button type="button" onClick={onBack} className="w-full sm:w-auto justify-center py-2.5 px-6 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-lg shadow-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    Back to Medical Profile
                </button>
            )}
             {step > 1 && (
                <button type="button" onClick={handleBack} className="w-full sm:w-auto justify-center py-2.5 px-6 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-lg shadow-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    Back
                </button>
            )}
            
            {step < TOTAL_STEPS && (
                <button type="button" onClick={handleNext} className="w-full sm:w-auto justify-center py-2.5 px-6 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    Next
                </button>
            )}
            {step === TOTAL_STEPS && (
                <button type="submit" disabled={isLoading} className="w-full sm:w-auto sm:max-w-xs sm:ml-auto flex justify-center py-3 px-4 border border-transparent rounded-lg shadow-sm text-base font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:bg-slate-400 disabled:cursor-not-allowed transition-colors">
                    {isLoading ? (
                    <div className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Analyzing...
                    </div>
                    ) : (
                    'Get AI Analysis'
                    )}
                </button>
            )}
        </div>
      </form>
    </div>
  );
};
