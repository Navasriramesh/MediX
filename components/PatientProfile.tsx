import React, { useState, useEffect, useRef } from 'react';
import type { PatientData, User } from '../types';
import { BLOOD_GROUPS } from '../constants';
import { MicrophoneIcon, StopIcon, ArrowLeftIcon, ArrowRightIcon } from './icons';

interface PatientProfileProps {
  user: User;
  onContinue: (patientData: Omit<PatientData, 'pastIllnesses' | 'medicationHistory' | 'knownAllergies'>) => void;
  initialData: PatientData | null;
  onGoToDashboard: () => void;
}

const initialErrors = {
    name: '', age: '', gender: '', address: '', bloodGroup: '', phoneNumber: '',
};


export const PatientProfile: React.FC<PatientProfileProps> = ({ user, onContinue, initialData, onGoToDashboard }) => {
  // FIX: Explicitly type the state to match the expected prop type in onContinue, preventing a type mismatch error.
  const [patientData, setPatientData] = useState<Omit<PatientData, 'pastIllnesses' | 'medicationHistory' | 'knownAllergies'>>(() => ({
    name: initialData?.name || '', 
    age: initialData?.age || '', 
    gender: initialData?.gender || '', 
    address: initialData?.address || '', 
    bloodGroup: initialData?.bloodGroup || '', 
    phoneNumber: initialData?.phoneNumber || ''
  }));
  const [errors, setErrors] = useState(initialErrors);

    // --- Voice Input State & Refs ---
    type ListeningField = { type: 'patient'; key: keyof typeof patientData };
    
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
          const { key } = listeningField;
          const finalTranscript = key === 'age' || key === 'phoneNumber' ? transcript.replace(/\D/g, '') : transcript;
          setPatientData(p => ({ ...p, [key]: finalTranscript }));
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

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    // FIX: Cast value to 'any' to satisfy TypeScript's stricter checks for union type properties like 'gender' and 'bloodGroup'.
    setPatientData(prev => ({ ...prev, [name]: value as any }));
    if (errors[name as keyof typeof errors]) {
        setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validate = () => {
    const newErrors = { ...initialErrors };
    let isValid = true;

    if (!patientData.name.trim()) { newErrors.name = 'Full name is required.'; isValid = false; }
    if (!patientData.age) { newErrors.age = 'Age is required.'; isValid = false; }
    else if (parseInt(patientData.age) <= 0 || parseInt(patientData.age) > 120) { newErrors.age = 'Please enter a valid age (1-120).'; isValid = false; }
    if (!patientData.gender) { newErrors.gender = 'Gender is required.'; isValid = false; }
    if (!patientData.address.trim()) { newErrors.address = 'Address is required.'; isValid = false; }
    if (!patientData.bloodGroup) { newErrors.bloodGroup = 'Blood group is required.'; isValid = false; }
    if (!patientData.phoneNumber.trim()) { newErrors.phoneNumber = 'Phone number is required.'; isValid = false; }
    else if (!/^\+?[0-9\s-]{10,15}$/.test(patientData.phoneNumber)) { newErrors.phoneNumber = 'Please enter a valid phone number.'; isValid = false; }

    setErrors(newErrors);
    return isValid;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      onContinue(patientData);
    }
  };

  const inputClass = "mt-1 block w-full px-4 py-3 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 sm:text-sm";
  const errorInputClass = "border-red-500 focus:border-red-500 focus:ring-red-500";
  const voiceInputClass = "pr-12";

  return (
    <div className="p-4 sm:p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg animate-fade-in">
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white mb-2 text-center">Patient Details</h2>
        <p className="text-center text-sm text-slate-500 dark:text-slate-400 mb-6 sm:mb-8">
            Step 1 of 2: Please enter your personal information.
        </p>

        <form onSubmit={handleSubmit} className="space-y-8 sm:space-y-12">
             <fieldset className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Full Name <span className="text-red-500">*</span></label>
                        <div className="relative">
                            <input type="text" name="name" id="name" value={patientData.name} onChange={handleInputChange} className={`${inputClass} ${voiceInputClass} ${errors.name ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} placeholder="e.g., Priya S" required aria-invalid={!!errors.name} aria-describedby="name-error" />
                            <VoiceInputButton field={{ type: 'patient', key: 'name' }} />
                        </div>
                        {errors.name && <p id="name-error" className="text-red-500 text-xs mt-1">{errors.name}</p>}
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="age" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Age <span className="text-red-500">*</span></label>
                            <div className="relative">
                                <input type="number" name="age" id="age" value={patientData.age} onChange={handleInputChange} className={`${inputClass} ${voiceInputClass} ${errors.age ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} placeholder="e.g., 27" required aria-invalid={!!errors.age} aria-describedby="age-error" />
                                <VoiceInputButton field={{ type: 'patient', key: 'age' }} />
                            </div>
                            {errors.age && <p id="age-error" className="text-red-500 text-xs mt-1">{errors.age}</p>}
                        </div>
                        <div>
                            <label htmlFor="gender" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Gender <span className="text-red-500">*</span></label>
                            <select id="gender" name="gender" value={patientData.gender} onChange={handleInputChange} className={`${inputClass} ${errors.gender ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} required aria-invalid={!!errors.gender} aria-describedby="gender-error">
                                <option value="" disabled>Select...</option>
                                <option>Male</option>
                                <option>Female</option>
                                <option>Other</option>
                            </select>
                            {errors.gender && <p id="gender-error" className="text-red-500 text-xs mt-1">{errors.gender}</p>}
                        </div>
                    </div>
                    <div className="md:col-span-2">
                        <label htmlFor="address" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Address <span className="text-red-500">*</span></label>
                         <div className="relative">
                            <input type="text" name="address" id="address" value={patientData.address} onChange={handleInputChange} className={`${inputClass} ${voiceInputClass} ${errors.address ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} placeholder="e.g., Chennai, India" required aria-invalid={!!errors.address} aria-describedby="address-error" />
                            <VoiceInputButton field={{ type: 'patient', key: 'address' }} />
                        </div>
                        {errors.address && <p id="address-error" className="text-red-500 text-xs mt-1">{errors.address}</p>}
                    </div>
                    <div>
                        <label htmlFor="bloodGroup" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Blood Group <span className="text-red-500">*</span></label>
                        <select id="bloodGroup" name="bloodGroup" value={patientData.bloodGroup} onChange={handleInputChange} className={`${inputClass} ${errors.bloodGroup ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} required aria-invalid={!!errors.bloodGroup} aria-describedby="bloodGroup-error">
                            <option value="" disabled>Select...</option>
                            {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                        </select>
                        {errors.bloodGroup && <p id="bloodGroup-error" className="text-red-500 text-xs mt-1">{errors.bloodGroup}</p>}
                    </div>
                    <div>
                        <label htmlFor="phoneNumber" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Phone Number <span className="text-red-500">*</span></label>
                        <div className="relative">
                            <input type="tel" name="phoneNumber" id="phoneNumber" value={patientData.phoneNumber} onChange={handleInputChange} className={`${inputClass} ${voiceInputClass} ${errors.phoneNumber ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} placeholder="e.g., +91 98765 43210" required aria-invalid={!!errors.phoneNumber} aria-describedby="phoneNumber-error" />
                            <VoiceInputButton field={{ type: 'patient', key: 'phoneNumber' }} />
                        </div>
                        {errors.phoneNumber && <p id="phoneNumber-error" className="text-red-500 text-xs mt-1">{errors.phoneNumber}</p>}
                    </div>
                </div>
            </fieldset>

            <div className="pt-6 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-4">
                <button type="button" onClick={onGoToDashboard} className="w-full sm:w-auto py-2.5 px-4 flex items-center justify-center gap-2 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-lg shadow-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    <ArrowLeftIcon className="h-4 w-4" />
                    Back to Dashboard
                </button>
                <button type="submit" className="w-full sm:w-auto py-2.5 px-4 flex items-center justify-center gap-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    Continue to Medical History
                    <ArrowRightIcon className="h-4 w-4" />
                </button>
            </div>
        </form>
    </div>
  );
};
