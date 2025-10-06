import { Symptom, SuggestedHospital } from './types';

export const CATEGORIZED_SYMPTOMS: { category: string; symptoms: Symptom[] }[] = [
  {
    category: 'General',
    symptoms: ['Fever', 'Fatigue', 'Chills', 'Body Aches', 'Sweating', 'Weight Loss (Unexplained)'],
  },
  {
    category: 'Head & Throat',
    symptoms: ['Headache', 'Sore Throat', 'Dizziness', 'Runny Nose', 'Congestion', 'Swollen Glands', 'Ear Pain'],
  },
  {
    category: 'Respiratory',
    symptoms: ['Cough', 'Shortness of Breath', 'Chest Pain', 'Wheezing'],
  },
  {
    category: 'Gastrointestinal',
    symptoms: ['Nausea or Vomiting', 'Diarrhea', 'Abdominal Pain', 'Constipation', 'Bloating', 'Loss of Appetite'],
  },
  {
    category: 'Sensory',
    symptoms: ['Loss of Smell or Taste', 'Blurred Vision', 'Ringing in Ears'],
  },
  {
    category: 'Skin',
    symptoms: ['Rash', 'Itching', 'Hives', 'Dry Skin', 'Allergic Reaction'],
  }
];

export const ALL_SYMPTOMS: Symptom[] = CATEGORIZED_SYMPTOMS.flatMap(c => c.symptoms);

export const LANGUAGES: string[] = [
    'English', 
    'Tamil',
    'Hindi',
    'Telugu',
    'Malayalam',
    'Kannada',
    'Bengali',
    'Marathi',
    'Spanish', 
    'French', 
    'German',
    'Mandarin',
    'Arabic'
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const DOSAGE_UNITS = ['mg', 'ml', 'tablets', 'drops'];
export const MEDICATION_FREQUENCIES = ['Once daily', 'Twice daily', 'After meals', 'Before meals'];
export const SYMPTOM_OCCURRENCES = ['Continuously', 'Occasionally', 'Only at night', 'Morning/Night', 'After food', 'Before food', 'Trigger-based'];

export const MOCK_HOSPITALS: SuggestedHospital[] = [
    { name: 'Apollo Hospital', address: 'Greams Lane, Off Greams Road, Chennai', openingTime: '24 Hours', closingTime: '24 Hours' },
    { name: 'Fortis Malar Hospital', address: 'Gandhi Nagar, Adyar, Chennai', openingTime: '24 Hours', closingTime: '24 Hours' },
    { name: 'MIOT International', address: 'Mount Poonamallee Road, Manapakkam, Chennai', openingTime: '24 Hours', closingTime: '24 Hours' },
    { name: 'Kauvery Hospital', address: 'Alwarpet, Chennai', openingTime: '24 Hours', closingTime: '24 Hours' }
];
