import React, { useState, useEffect } from 'react';
import type { PatientData, User, CurrentMedication } from '../types';
import { BLOOD_GROUPS, DOSAGE_UNITS, MEDICATION_FREQUENCIES } from '../constants';
import { PencilIcon, XCircleIcon, PlusCircleIcon, ArrowLeftIcon } from './icons';

interface ProfilePageProps {
  user: User;
  patientData: PatientData | null;
  currentMedications: CurrentMedication[];
  onSave: (data: PatientData, meds: CurrentMedication[]) => void;
  onBack: () => void;
}

const initialPatientData: PatientData = {
    name: '', age: '', gender: '', address: '', bloodGroup: '', phoneNumber: '',
    pastIllnesses: '', medicationHistory: '', knownAllergies: ''
};

export const ProfilePage: React.FC<ProfilePageProps> = ({ user, patientData, currentMedications, onSave, onBack }) => {
    const [isEditing, setIsEditing] = useState(false);
    
    const [formData, setFormData] = useState<PatientData>(() => patientData || initialPatientData);
    const [formMeds, setFormMeds] = useState<CurrentMedication[]>(() => currentMedications || []);
    const [errors, setErrors] = useState<any>({});
    
    useEffect(() => {
        setFormData(patientData || initialPatientData);
        setFormMeds(currentMedications || []);
    }, [patientData, currentMedications]);
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value as any }));
        if (errors[name]) setErrors((p: any) => ({...p, [name]: ''}));
    };
    
    const handleMedicationChange = (id: string, field: keyof Omit<CurrentMedication, 'id'>, value: string) => {
        setFormMeds(prev => prev.map(m => m.id === id ? { ...m, [field]: value } : m));
    };
    
    const addMedication = () => {
        setFormMeds(prev => [...prev, { id: `med-${Date.now()}`, name: '', dosageAmount: '', dosageUnit: '', frequency: '' }]);
    };

    const removeMedication = (id: string) => {
        setFormMeds(prev => prev.filter(m => m.id !== id));
    };

    const validate = () => {
        const newErrors: any = {};
        if (!formData.name.trim()) newErrors.name = 'Full name is required.';
        if (!formData.age) newErrors.age = 'Age is required.';
        if (!formData.gender) newErrors.gender = 'Gender is required.';
        if (!formData.address.trim()) newErrors.address = 'Address is required.';
        if (!formData.bloodGroup) newErrors.bloodGroup = 'Blood group is required.';
        if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required.';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleSave = () => {
        if (validate()) {
            onSave(formData, formMeds);
            setIsEditing(false);
        }
    };
    
    const handleCancel = () => {
        setFormData(patientData || initialPatientData);
        setFormMeds(currentMedications || []);
        setIsEditing(false);
        setErrors({});
    };

    const inputClass = "mt-1 block w-full px-4 py-3 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-lg shadow-sm focus:outline-none focus:ring-2 sm:text-sm";
    const errorInputClass = "border-red-500 focus:border-red-500 focus:ring-red-500";
    
    return (
        <div className="p-6 sm:p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg animate-fade-in">
            <header className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-6 pb-4 border-b border-slate-200 dark:border-slate-700">
                <div>
                    <h2 className="text-3xl font-bold text-slate-800 dark:text-white">My Profile</h2>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">View and manage your personal and medical information.</p>
                </div>
                {!isEditing ? (
                    <button onClick={() => setIsEditing(true)} className="w-full sm:w-auto flex items-center justify-center gap-2 py-2.5 px-6 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                        <PencilIcon className="h-4 w-4" /> Edit Profile
                    </button>
                ) : (
                    <div className="flex flex-col sm:flex-row gap-3">
                        <button onClick={handleSave} className="w-full sm:w-auto flex items-center justify-center gap-2 py-2.5 px-6 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
                            Save Changes
                        </button>
                        <button onClick={handleCancel} className="w-full sm:w-auto flex items-center justify-center py-2.5 px-6 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-lg text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600">
                            Cancel
                        </button>
                    </div>
                )}
            </header>
            
            {!isEditing ? (
                <ViewMode patientData={patientData} currentMedications={currentMedications} />
            ) : (
                <EditMode 
                    formData={formData}
                    formMeds={formMeds}
                    handleInputChange={handleInputChange}
                    handleMedicationChange={handleMedicationChange}
                    addMedication={addMedication}
                    removeMedication={removeMedication}
                    errors={errors}
                    inputClass={inputClass}
                    errorInputClass={errorInputClass}
                />
            )}
            
            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-700">
                <button onClick={onBack} className="w-full sm:w-auto py-2.5 px-4 flex items-center justify-center gap-2 border border-slate-300 dark:border-slate-600 text-sm font-medium rounded-lg shadow-sm text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                    <ArrowLeftIcon className="h-4 w-4" /> Back to Dashboard
                </button>
            </div>
        </div>
    );
};

const ViewMode: React.FC<{patientData: PatientData | null, currentMedications: CurrentMedication[]}> = ({ patientData, currentMedications }) => (
    <div className="space-y-8">
        {!patientData || !patientData.name ? (
             <p className="text-center py-8 text-slate-500 dark:text-slate-400">Your profile is empty. Click "Edit Profile" to add your information.</p>
        ) : (
            <>
                <ProfileSection title="Personal Information">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-6 gap-x-4">
                        <InfoItem label="Full Name" value={patientData.name} />
                        <InfoItem label="Age" value={patientData.age} />
                        <InfoItem label="Gender" value={patientData.gender} />
                        <InfoItem label="Blood Group" value={patientData.bloodGroup} />
                        <InfoItem label="Phone Number" value={patientData.phoneNumber} />
                        <InfoItem label="Address" value={patientData.address} />
                    </div>
                </ProfileSection>
                <ProfileSection title="Medical History">
                     <div className="grid grid-cols-1 md:grid-cols-1 gap-y-6">
                        <InfoItem label="Known Allergies" value={patientData.knownAllergies || 'None specified'} />
                        <InfoItem label="Past Illnesses" value={patientData.pastIllnesses || 'None specified'} />
                        <InfoItem label="Medication History" value={patientData.medicationHistory || 'None specified'} />
                     </div>
                </ProfileSection>
                <ProfileSection title="Current Medications">
                    {currentMedications.length > 0 ? (
                         <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                                <thead className="text-xs text-slate-700 uppercase bg-slate-100 dark:bg-slate-700 dark:text-slate-300">
                                    <tr>
                                        <th scope="col" className="px-4 py-3">Medication</th>
                                        <th scope="col" className="px-4 py-3">Dosage</th>
                                        <th scope="col" className="px-4 py-3">Frequency</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {currentMedications.map(med => (
                                        <tr key={med.id} className="bg-white border-b dark:bg-slate-800 dark:border-slate-700">
                                            <th scope="row" className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap dark:text-white">{med.name}</th>
                                            <td className="px-4 py-3">{med.dosageAmount} {med.dosageUnit}</td>
                                            <td className="px-4 py-3">{med.frequency}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-slate-500 dark:text-slate-400 text-sm">No current medications listed.</p>
                    )}
                </ProfileSection>
            </>
        )}
    </div>
);

const EditMode: React.FC<any> = ({ formData, formMeds, handleInputChange, handleMedicationChange, addMedication, removeMedication, errors, inputClass, errorInputClass }) => (
    <form className="space-y-8">
        <fieldset>
            <legend className="text-lg font-medium text-slate-900 dark:text-white mb-4">Personal Information</legend>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                <div>
                    <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Full Name *</label>
                    <input type="text" name="name" id="name" value={formData.name} onChange={handleInputChange} className={`${inputClass} ${errors.name ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} />
                    {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name}</p>}
                </div>
                 <div className="grid grid-cols-2 gap-4">
                     <div>
                        <label htmlFor="age" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Age *</label>
                        <input type="number" name="age" id="age" value={formData.age} onChange={handleInputChange} className={`${inputClass} ${errors.age ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} />
                        {errors.age && <p className="text-red-500 text-xs mt-1">{errors.age}</p>}
                    </div>
                    <div>
                        <label htmlFor="gender" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Gender *</label>
                        <select id="gender" name="gender" value={formData.gender} onChange={handleInputChange} className={`${inputClass} ${errors.gender ? errorInputClass : 'focus:ring-primary focus:border-primary'}`}>
                            <option value="" disabled>Select...</option><option>Male</option><option>Female</option><option>Other</option>
                        </select>
                         {errors.gender && <p className="text-red-500 text-xs mt-1">{errors.gender}</p>}
                    </div>
                </div>
                <div className="md:col-span-2">
                    <label htmlFor="address" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Address *</label>
                    <input type="text" name="address" id="address" value={formData.address} onChange={handleInputChange} className={`${inputClass} ${errors.address ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} />
                    {errors.address && <p className="text-red-500 text-xs mt-1">{errors.address}</p>}
                </div>
                 <div>
                    <label htmlFor="bloodGroup" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Blood Group *</label>
                    <select id="bloodGroup" name="bloodGroup" value={formData.bloodGroup} onChange={handleInputChange} className={`${inputClass} ${errors.bloodGroup ? errorInputClass : 'focus:ring-primary focus:border-primary'}`}>
                        <option value="" disabled>Select...</option>{BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                     {errors.bloodGroup && <p className="text-red-500 text-xs mt-1">{errors.bloodGroup}</p>}
                </div>
                <div>
                    <label htmlFor="phoneNumber" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Phone Number *</label>
                    <input type="tel" name="phoneNumber" id="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} className={`${inputClass} ${errors.phoneNumber ? errorInputClass : 'focus:ring-primary focus:border-primary'}`} />
                    {errors.phoneNumber && <p className="text-red-500 text-xs mt-1">{errors.phoneNumber}</p>}
                </div>
            </div>
        </fieldset>

         <fieldset>
            <legend className="text-lg font-medium text-slate-900 dark:text-white mb-4">Medical History</legend>
            <div className="space-y-5">
                <div>
                    <label htmlFor="knownAllergies" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Known Allergies</label>
                    <textarea id="knownAllergies" name="knownAllergies" rows={2} value={formData.knownAllergies} onChange={handleInputChange} className={`${inputClass} focus:ring-primary focus:border-primary`} placeholder="e.g., Dust, Penicillin"></textarea>
                </div>
                 <div>
                    <label htmlFor="pastIllnesses" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Past Illnesses</label>
                    <textarea id="pastIllnesses" name="pastIllnesses" rows={2} value={formData.pastIllnesses} onChange={handleInputChange} className={`${inputClass} focus:ring-primary focus:border-primary`} placeholder="e.g., Diabetes, Asthma"></textarea>
                </div>
                 <div>
                    <label htmlFor="medicationHistory" className="block text-sm font-medium text-slate-700 dark:text-slate-300">Medication History (Previously Taken)</label>
                    <textarea id="medicationHistory" name="medicationHistory" rows={2} value={formData.medicationHistory} onChange={handleInputChange} className={`${inputClass} focus:ring-primary focus:border-primary`} placeholder="List of medications previously taken"></textarea>
                </div>
            </div>
        </fieldset>

        <fieldset>
            <legend className="text-lg font-medium text-slate-900 dark:text-white mb-4">Current Medications</legend>
             <div className="space-y-4">
                {formMeds.map((med: CurrentMedication) => (
                    <div key={med.id} className="p-4 border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 relative">
                        <button type="button" onClick={() => removeMedication(med.id)} className="absolute top-2 right-2 text-slate-400 hover:text-red-500"><XCircleIcon className="h-6 w-6" /></button>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="md:col-span-2">
                                <label htmlFor={`medName-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Medication Name</label>
                                <input type="text" id={`medName-${med.id}`} value={med.name} onChange={e => handleMedicationChange(med.id, 'name', e.target.value)} placeholder="e.g., Cetirizine" className={`${inputClass} !py-2.5`} />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label htmlFor={`medDosage-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Dosage</label>
                                    <input type="text" id={`medDosage-${med.id}`} value={med.dosageAmount} onChange={e => handleMedicationChange(med.id, 'dosageAmount', e.target.value)} placeholder="e.g., 10" className={`${inputClass} !py-2.5`} />
                                </div>
                                <div>
                                    <label htmlFor={`medUnit-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Unit</label>
                                    <select id={`medUnit-${med.id}`} value={med.dosageUnit} onChange={e => handleMedicationChange(med.id, 'dosageUnit', e.target.value as any)} className={`${inputClass} !py-2.5`}>
                                        <option value="" disabled>...</option>{DOSAGE_UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                                    </select>
                                </div>
                            </div>
                            <div>
                                <label htmlFor={`medFreq-${med.id}`} className="block text-xs font-medium text-slate-700 dark:text-slate-300">Frequency</label>
                                <select id={`medFreq-${med.id}`} value={med.frequency} onChange={e => handleMedicationChange(med.id, 'frequency', e.target.value as any)} className={`${inputClass} !py-2.5`}>
                                    <option value="" disabled>Select...</option>{MEDICATION_FREQUENCIES.map(f => <option key={f} value={f}>{f}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
             <button type="button" onClick={addMedication} className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 px-4 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-lg text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50">
                <PlusCircleIcon className="h-5 w-5" /> Add Medication
            </button>
        </fieldset>
    </form>
);

const ProfileSection: React.FC<{title: string, children: React.ReactNode}> = ({ title, children }) => (
    <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
        <h3 className="text-xl font-semibold text-slate-800 dark:text-white mb-4">{title}</h3>
        {children}
    </div>
);

const InfoItem: React.FC<{label: string, value: string | undefined}> = ({ label, value }) => (
    <div>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-slate-700 dark:text-slate-200 mt-1 whitespace-pre-wrap text-base">{value || 'Not provided'}</p>
    </div>
);