import React, { useState, useEffect, useRef } from 'react';
import type { PatientData, CurrentMedication, User } from '../types';
import { DOSAGE_UNITS, MEDICATION_FREQUENCIES } from '../constants';
import { XCircleIcon, PlusCircleIcon, MicrophoneIcon, StopIcon, ArrowLeftIcon, ArrowRightIcon } from './icons';

interface PatientMedicalProfileProps {
  user: User;
  onContinue: (medicalData: Pick<PatientData, 'pastIllnesses' | 'medicationHistory' | 'knownAllergies'>, currentMedications: CurrentMedication[]) => void;
  initialPatientData: PatientData | null;
  initialMedications: CurrentMedication[] | null;
  onBack: () => void;
}

const initialErrors = {
    medications: ''
};


export const PatientMedicalProfile: React.FC<PatientMedicalProfileProps> = ({ user, onContinue, initialPatientData, initialMedications, onBack }) => {
  const [medicalData, setMedicalData] = useState({
      pastIllnesses: initialPatientData?.pastIllnesses || '',
      medicationHistory: initialPatientData?.medicationHistory || '',
      knownAllergies: initialPatientData?.knownAllergies || '',
  });
  const [currentMedications, setCurrentMedications] = useState<CurrentMedication[]>(() => initialMedications || []);
  const [errors, setErrors] = useState(initialErrors);

    // --- Voice Input State & Refs ---
    type ListeningField = { type: 'history'; key: keyof typeof medicalData } | 
                          { type: 'medication'; id: string; key: keyof Omit<CurrentMedication, 'id'> };
    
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
          if (type === 'history') {
              setMedicalData(p => ({ ...p, [key]: transcript }));
          } else if (type === 'medication' && id) {
              const finalTranscript = key === 'dosageAmount' ? transcript.replace(/\D/g, '') : transcript;
              setCurrentMedications(prev => prev.map(m => m.id === id ? { ...m, [key]: finalTranscript } : m));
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

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setMedicalData(prev => ({ ...prev, [name]: value }));
  };

  const handleMedicationChange = (id: string, field: keyof Omit<CurrentMedication, 'id'>, value: string) => {
    setCurrentMedications(prevMeds => prevMeds.map(med => med.id === id ? { ...med, [field]: value } : med));
    if (errors.medications) setErrors(p => ({...p, medications: ''}));
  };
  
  const addMedication = () => {
    setCurrentMedications(prevMeds => [...prevMeds, { id: `med-${Date.now()}`, name: '', dosageAmount: '', dosageUnit: '', frequency: '' }]);
  };

  const removeMedication = (id: string) => {
    setCurrentMedications(prevMeds => prevMeds.filter(med => med.id !== id));
  };

  const validate = () => {
    const newErrors = { ...initialErrors };
    let isValid = true;
    
    for (const med of currentMedications) {
        if (!med.name.trim() || !med.dosageAmount.trim() || !med.dosageUnit || !med.frequency) {
          newErrors.medications = 'Please complete all fields for each medication or remove incomplete entries.';
          isValid = false;
          break;
        }
    }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onContinue(medicalData, currentMedications);
    }
  };

  const inputClass = "mt-1 block w-full px-4 py-3 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 sm:text-sm";
  const textareaClass = `${inputClass} focus:ring-primary focus:border-primary`;
  const voiceInputClass = "pr-12";

  return (
    <div className="p-4 sm:p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg animate-fade-in">
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2 text-center">Medical Profile</h2>
        <p className="text-center text-sm text-slate-500 dark:text-slate-400 mb-6 sm:mb-8">
            Step 2 of 2: Provide your medical background and current medications.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8 sm:space-y-12">
            <fieldset className="space-y-8">
                <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30 space-y-6">
                    <div>
                        <label htmlFor="pastIllnesses" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Past Illnesses</label>
                        <div className="relative">
                            <textarea id="pastIllnesses" name="pastIllnesses" rows={2} value={medicalData.pastIllnesses} onChange={handleInputChange} className={`${textareaClass} ${voiceInputClass}`} placeholder="e.g., Diabetes, Asthma, Tuberculosis... (Optional)"></textarea>
                            <VoiceInputButton field={{ type: 'history', key: 'pastIllnesses' }} />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="medicationHistory" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Medication History (Previously Taken)</label>
                        <div className="relative">
                            <textarea id="medicationHistory" name="medicationHistory" rows={2} value={medicalData.medicationHistory} onChange={handleInputChange} className={`${textareaClass} ${voiceInputClass}`} placeholder="List of medications previously taken (Optional)"></textarea>
                            <VoiceInputButton field={{ type: 'history', key: 'medicationHistory' }} />
                        </div>
                    </div>
                    <div>
                        <label htmlFor="knownAllergies" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Known Allergies</label>
                        <div className="relative">
                            <textarea id="knownAllergies" name="knownAllergies" rows={2} value={medicalData.knownAllergies} onChange={handleInputChange} className={`${textareaClass} ${voiceInputClass}`} placeholder="Include any drug or food allergies (e.g., Dust, Penicillin) (Optional)"></textarea>
                            <VoiceInputButton field={{ type: 'history', key: 'knownAllergies' }} />
                        </div>
                    </div>
                </div>
                
                <div className="space-y-6">
                    <h3 className="text-lg font-medium text-slate-900 dark:text-white px-1">Current Medications</h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 px-1">List any medicines you are currently taking. Click "Add Medication" to add a new entry.</p>
                    <div className="space-y-4">
                        {currentMedications.map((med) => (
                            <div key={med.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 relative">
                                <button type="button" onClick={() => removeMedication(med.id)} className="absolute top-2 right-2 text-slate-400 hover:text-red-500" aria-label="Remove medication">
                                    <XCircleIcon className="h-6 w-6" />
                                </button>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                    <div className="md:col-span-2">
                                        <label htmlFor={`medName-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Medication Name</label>
                                        <div className="relative">
                                            <input type="text" id={`medName-${med.id}`} value={med.name} onChange={e => handleMedicationChange(med.id, 'name', e.target.value)} placeholder="e.g., Cetirizine" className={`${inputClass} !py-2.5 ${voiceInputClass}`} />
                                            <VoiceInputButton field={{ type: 'medication', id: med.id, key: 'name' }} />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                        <div>
                                            <label htmlFor={`medDosage-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Dosage</label>
                                            <div className="relative">
                                                <input type="text" id={`medDosage-${med.id}`} value={med.dosageAmount} onChange={e => handleMedicationChange(med.id, 'dosageAmount', e.target.value)} placeholder="e.g., 10" className={`${inputClass} !py-2.5 ${voiceInputClass}`} />
                                                <VoiceInputButton field={{ type: 'medication', id: med.id, key: 'dosageAmount' }} />
                                            </div>
                                        </div>
                                        <div>
                                            <label htmlFor={`medUnit-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Unit</label>
                                            <select id={`medUnit-${med.id}`} value={med.dosageUnit} onChange={e => handleMedicationChange(med.id, 'dosageUnit', e.target.value as any)} className={`${inputClass} !py-2.5`}>
                                                <option value="" disabled>...</option>
                                                {DOSAGE_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                            </select>
                                        </div>
                                    </div>
                                    <div>
                                        <label htmlFor={`medFreq-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Frequency</label>
                                        <select id={`medFreq-${med.id}`} value={med.frequency} onChange={e => handleMedicationChange(med.id, 'frequency', e.target.value as any)} className={`${inputClass} !py-2.5`}>
                                            <option value="" disabled>Select...</option>
                                            {MEDICATION_FREQUENCIES.map(f => <option key={f} value={f}>{f}</option>)}
                                        </select>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    <button type="button" onClick={addMedication} className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                        <PlusCircleIcon className="h-5 w-5" /> Add Medication
                    </button>
                    {errors.medications && <p className="text-red-500 text-sm text-center font-medium mt-4">{errors.medications}</p>}
                </div>
            </fieldset>

            <div className="pt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
                <button type="button" onClick={onBack} className="w-full sm:w-auto py-2.5 px-4 flex items-center justify-center gap-2 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-lg shadow-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    <ArrowLeftIcon className="h-4 w-4" />
                    Back to Patient Details
                </button>
                <button type="submit" className="w-full sm:w-auto py-2.5 px-4 flex items-center justify-center gap-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    Save & Continue to Symptoms
                    <ArrowRightIcon className="h-4 w-4" />
                </button>
            </div>
        </form>
    </div>
  );
};
