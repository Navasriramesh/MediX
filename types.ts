export interface User {
  name: string;
  email: string;
  language: string;
}

export interface PatientData {
  name: string;
  age: string;
  gender: 'Male' | 'Female' | 'Other' | '';
  address: string;
  bloodGroup: 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | '';
  phoneNumber: string;
  pastIllnesses: string;
  medicationHistory: string;
  knownAllergies: string;
}

export interface CurrentMedication {
    id: string;
    name: string;
    dosageAmount: string;
    dosageUnit: 'mg' | 'ml' | 'tablets' | 'drops' | '';
    frequency: 'Once daily' | 'Twice daily' | 'After meals' | 'Before meals' | '';
}

export type Symptom = string;

export interface SymptomDetail {
  name: Symptom;
  duration: string;
  occurrence: 'Continuously' | 'Occasionally' | 'Only at night' | 'Morning/Night' | 'After food' | 'Before food' | 'Trigger-based' | '';
  severity: 'Mild' | 'Moderate' | 'Severe';
  notes: string;
}

export enum Severity {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
}

export interface SuggestedHospital {
    name: string;
    address: string;
    openingTime: string;
    closingTime: string;
}

export interface AIResponse {
  severity: Severity;
  diseaseName: string;
  conditionExplanation: string;
  preventionGuidance: string;
  dos: string[];
  donts: string[];
  medicineSuggestions: string[];
  prescriptionConsiderations?: string[];
  nextSteps: string;
  suggestedHospitals?: SuggestedHospital[];
}

export interface AnalysisSession {
  id: string;
  date: string;
  patientData: PatientData;
  currentMedications: CurrentMedication[];
  symptoms: SymptomDetail[];
  result: AIResponse;
}

export interface MessagePart {
    text?: string;
    inlineData?: {
        mimeType: string;
        data: string;
    };
}
export interface Message {
    role: 'user' | 'model';
    parts: MessagePart[];
}
