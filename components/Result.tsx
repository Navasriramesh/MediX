
import React, { useEffect, useRef, useState, useCallback } from 'react';
import type { PatientData, SymptomDetail, AIResponse, User, CurrentMedication, SuggestedHospital } from '../types';
import { Severity } from '../types';
import { CheckCircleIcon, ExclamationCircleIcon, ShieldExclamationIcon, DownloadIcon, PencilIcon, ChatBubbleLeftRightIcon, HomeIcon, PlusCircleIcon, XCircleIcon } from './icons';
import { MOCK_HOSPITALS } from '../constants';

declare global {
  interface Window {
    initMap?: () => void;
    google: any;
  }
}

interface PlaceResult {
    name?: string;
    vicinity?: string;
    opening_hours?: {
        isOpen: () => boolean;
    };
    geometry?: {
        location: any;
    };
}

interface ResultProps {
  user: User;
  patientData: PatientData;
  currentMedications: CurrentMedication[];
  symptoms: SymptomDetail[];
  result: AIResponse;
  onGoToDashboard: () => void;
  onGenerateReport: () => void;
  onStartChat: () => void;
  onEditDetails: () => void;
}

const severityConfig = {
  [Severity.Low]: {
    title: "Low Severity",
    Icon: CheckCircleIcon,
    containerClasses: "bg-green-100 dark:bg-green-900/30",
    textClasses: "text-green-800 dark:text-green-200",
    iconClasses: "text-green-600 dark:text-green-400",
  },
  [Severity.Medium]: {
    title: "Medium Severity",
    Icon: ExclamationCircleIcon,
    containerClasses: "bg-yellow-100 dark:bg-yellow-900/30",
    textClasses: "text-yellow-800 dark:text-yellow-200",
    iconClasses: "text-yellow-600 dark:text-yellow-400",
  },
  [Severity.High]: {
    title: "High Severity",
    Icon: ShieldExclamationIcon,
    containerClasses: "bg-red-100 dark:bg-red-900/30",
    textClasses: "text-red-800 dark:text-red-200",
    iconClasses: "text-red-600 dark:text-red-400",
  }
};

const HighSeverityMapSection: React.FC<{ patientAddress: string, suggestedHospitals: SuggestedHospital[] | undefined }> = ({ patientAddress, suggestedHospitals }) => {
    const mapRef = useRef<HTMLDivElement>(null);
    const [hospitals, setHospitals] = useState<PlaceResult[]>([]);
    const [mapStatus, setMapStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
    const [mapError, setMapError] = useState<string | null>(null);

    const fallbackHospitals = (suggestedHospitals && suggestedHospitals.length > 0) ? suggestedHospitals : MOCK_HOSPITALS;

    const initMap = useCallback(async () => {
        if (!window.google || !mapRef.current) {
            setMapStatus('error');
            setMapError('Google Maps failed to load.');
            return;
        }

        try {
// FIX: Cast the result of importLibrary to `any` because the `google` namespace is not available for typing.
            const { Map } = await window.google.maps.importLibrary("maps") as any;
            const { AdvancedMarkerElement } = await window.google.maps.importLibrary("marker") as any;
            const geocoder = new window.google.maps.Geocoder();

            geocoder.geocode({ address: patientAddress }, (results, status) => {
                if (status !== 'OK' || !results || results.length === 0) {
                    setMapStatus('error');
                    setMapError(`Could not find location for address: ${patientAddress}.`);
                    return;
                }

                const location = results[0].geometry.location;
                const map = new Map(mapRef.current!, {
                    center: location,
                    zoom: 13,
                    mapId: 'MEDIX_MAP_ID'
                });

                const placesService = new window.google.maps.places.PlacesService(map);
                placesService.nearbySearch({
                    location,
                    radius: 5000, // 5km radius
                    type: 'hospital'
                }, (places, placesStatus) => {
                    if (placesStatus === 'OK' && places) {
                        setHospitals(places.slice(0, 10)); // Limit to 10 results
                        setMapStatus('loaded');
                        places.slice(0, 10).forEach(place => {
                            if (place.geometry?.location) {
                                new AdvancedMarkerElement({ map, position: place.geometry.location, title: place.name });
                            }
                        });
                    } else {
                        setMapStatus('error');
                        setMapError('Could not find nearby hospitals.');
                    }
                });
            });
        } catch (error) {
            console.error("Google Maps library import failed:", error);
            setMapStatus('error');
            setMapError('A critical error occurred while loading map components.');
        }
    }, [patientAddress]);

    useEffect(() => {
        const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY;

        if (!GOOGLE_MAPS_API_KEY) {
            console.warn("Google Maps API key not provided. Falling back to static list.");
            setMapStatus('error');
            setMapError('Map service is currently unavailable.');
            return;
        }

        const scriptId = 'google-maps-script';
        if (window.google) {
            initMap();
            return;
        }

        if (document.getElementById(scriptId)) {
            return;
        }

        const script = document.createElement('script');
        script.id = scriptId;
        script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,marker,geocoding&callback=initMap`;
        script.async = true;
        script.onerror = () => {
             setMapStatus('error');
             setMapError('Failed to load the Google Maps script.');
        };

        window.initMap = initMap;
        document.head.appendChild(script);

        return () => {
            const mapScript = document.getElementById(scriptId);
            if (mapScript) {
                // mapScript.remove(); // Removing the script can be problematic if other components use it.
            }
            delete window.initMap;
        };

    }, [initMap]);

    return (
        <>
            <h3 className="text-lg font-semibold text-red-600 dark:text-red-400 mb-4">Urgent: Find Nearby Hospital</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">Based on your symptoms, immediate medical attention is strongly advised. The map below shows hospitals near your provided address.</p>
            
            {mapStatus === 'loading' && <div className="text-center p-8 bg-slate-100 dark:bg-slate-700 rounded-lg">Loading map and searching for hospitals...</div>}
            
            {mapStatus === 'error' && (
                <div className="p-4 rounded-lg bg-yellow-100 dark:bg-yellow-900/30 border border-yellow-500 dark:border-yellow-600">
                    <p className="text-center font-semibold text-yellow-700 dark:text-yellow-300 mb-3">{mapError}</p>
                    <p className="text-center text-sm text-yellow-600 dark:text-yellow-400 mb-4">Showing a general list of hospitals instead:</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {fallbackHospitals.map(hospital => (
                            <div key={hospital.name} className="p-4 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50">
                                <h4 className="font-bold text-slate-800 dark:text-white">{hospital.name}</h4>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{hospital.address}</p>
                                <div className="mt-2 text-xs flex justify-between items-center text-slate-600 dark:text-slate-300">
                                    <span>Opening: {hospital.openingTime}</span>
                                    <span>Closing: {hospital.closingTime}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {mapStatus === 'loaded' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div ref={mapRef} className="lg:col-span-2 h-96 min-h-[300px] rounded-lg bg-slate-200 dark:bg-slate-700" />
                    <div className="lg:col-span-1 max-h-96 overflow-y-auto space-y-3 pr-2">
                        {hospitals.length > 0 ? (
                            hospitals.map((hospital, index) => (
                                <div key={`${hospital.name}-${index}`} className="p-3 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-700/50">
                                    <h4 className="font-bold text-sm text-slate-800 dark:text-white">{hospital.name}</h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{hospital.vicinity}</p>
                                    <div className="mt-2 text-xs font-semibold">
                                        {hospital.opening_hours?.isOpen()
                                            ? <span className="text-green-600 dark:text-green-400">Open Now</span>
                                            : <span className="text-red-500 dark:text-red-400">Closed</span>
                                        }
                                    </div>
                                </div>
                            ))
                        ) : (
                           <p className="text-center p-4">No hospitals found within a 5km radius.</p>
                        )}
                    </div>
                </div>
            )}
        </>
    );
};

export const Result: React.FC<ResultProps> = ({ user, patientData, currentMedications, symptoms, result, onGoToDashboard, onGenerateReport, onStartChat, onEditDetails }) => {
  const config = severityConfig[result.severity];
  
  const renderRecommendation = () => {
    switch(result.severity) {
        case Severity.Low:
            return (
                <>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Self-Care Guidance</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <GuidanceCard title="Do's" items={result.dos} icon={<PlusCircleIcon className="h-6 w-6 text-green-500" />} iconBg="bg-green-100 dark:bg-green-900/30" />
                        <GuidanceCard title="Don'ts" items={result.donts} icon={<XCircleIcon className="h-6 w-6 text-red-500" />} iconBg="bg-red-100 dark:bg-red-900/30" />
                    </div>
                    {result.medicineSuggestions.length > 0 && (
                        <div className="mt-6">
                             <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">Suggested Over-the-Counter Medication</h4>
                             <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-300 space-y-1">
                                {result.medicineSuggestions.map((med, i) => <li key={i}>{med}</li>)}
                             </ul>
                        </div>
                    )}
                </>
            );
        case Severity.Medium:
            return (
                <>
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-white mb-4">Recommendations & Next Steps</h3>
                    {result.medicineSuggestions.length > 0 && (
                         <div className="mb-6">
                             <h4 className="font-semibold text-slate-700 dark:text-slate-200 mb-2">Suggested Medication</h4>
                             <ul className="list-disc list-inside text-sm text-slate-600 dark:text-slate-300 space-y-1">
                                {result.medicineSuggestions.map((med, i) => <li key={i}>{med}</li>)}
                             </ul>
                        </div>
                    )}
                     <div className="p-4 rounded-lg bg-primary-light dark:bg-primary/20 text-center">
                         <h4 className="font-bold text-primary-dark dark:text-primary-light">Need More Clarity?</h4>
                         <p className="text-sm text-primary-dark dark:text-primary-light mt-1 mb-3">Our AI consultant can help answer your follow-up questions about this report.</p>
                         <button onClick={onStartChat} className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-primary hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary">
                             <ChatBubbleLeftRightIcon className="h-5 w-5 mr-2" />
                             Chat with AI
                         </button>
                     </div>
                </>
            );
        case Severity.High:
            return <HighSeverityMapSection patientAddress={patientData.address} suggestedHospitals={result.suggestedHospitals} />;
    }
  };

  return (
    <div className="p-6 sm:p-8 bg-white dark:bg-slate-800 rounded-xl shadow-lg animate-fade-in space-y-8 w-full">
      <header className="text-center pb-4 border-b border-slate-200 dark:border-slate-700">
        <h2 className="text-3xl font-bold text-slate-800 dark:text-white">Medical Report</h2>
        <p className="text-slate-500 dark:text-slate-400 mt-2">For: {patientData.name} | Generated: {new Date().toLocaleDateString()}</p>
      </header>

      <div className="space-y-6">
        <ReportSection title="Patient Details">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-4 gap-x-6 text-sm">
                <InfoItem label="Name" value={patientData.name} />
                <InfoItem label="Age" value={patientData.age} />
                <InfoItem label="Gender" value={patientData.gender} />
                <InfoItem label="Blood Group" value={patientData.bloodGroup} />
                <InfoItem label="Phone" value={patientData.phoneNumber} />
                <InfoItem label="Address" value={patientData.address} />
            </div>
        </ReportSection>

        <ReportSection title="Medical History">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <InfoItem label="Past Illnesses" value={patientData.pastIllnesses} fullWidth />
                <InfoItem label="Medication History" value={patientData.medicationHistory} fullWidth />
                <InfoItem label="Known Allergies" value={patientData.knownAllergies} fullWidth />
            </div>
        </ReportSection>

        {currentMedications.length > 0 && (
            <ReportSection title="Current Medications">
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
            </ReportSection>
        )}

        <ReportSection title="Symptom Details">
            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left text-slate-500 dark:text-slate-400">
                    <thead className="text-xs text-slate-700 uppercase bg-slate-100 dark:bg-slate-700 dark:text-slate-300">
                        <tr>
                            <th scope="col" className="px-4 py-3">Symptom</th>
                            <th scope="col" className="px-4 py-3">Duration</th>
                            <th scope="col" className="px-4 py-3">Severity</th>
                            <th scope="col" className="px-4 py-3">Occurrence</th>
                            <th scope="col" className="px-4 py-3">Notes</th>
                        </tr>
                    </thead>
                    <tbody>
                        {symptoms.map(s => (
                            <tr key={s.name} className="bg-white border-b dark:bg-slate-800 dark:border-slate-700">
                                <th scope="row" className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap dark:text-white">{s.name}</th>
                                <td className="px-4 py-3">{s.duration}</td>
                                <td className="px-4 py-3">{s.severity}</td>
                                <td className="px-4 py-3">{s.occurrence || 'N/A'}</td>
                                <td className="px-4 py-3">{s.notes || 'N/A'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </ReportSection>
        
        <ReportSection title="AI Analysis">
            <div className={`p-4 rounded-lg flex items-center gap-4 ${config.containerClasses}`}>
                <config.Icon className={`h-8 w-8 flex-shrink-0 ${config.iconClasses}`} />
                <div>
                    <h4 className={`font-bold ${config.textClasses}`}>{config.title}</h4>
                    <p className={`text-sm font-medium ${config.textClasses}`}>{result.nextSteps}</p>
                </div>
            </div>
            <div className="mt-4 space-y-3 text-sm">
                <InfoItem label="Possible Condition" value={result.diseaseName} />
                <InfoItem label="Explanation" value={result.conditionExplanation} />
            </div>
            <div className="mt-6">
                {renderRecommendation()}
            </div>
        </ReportSection>
      </div>

      <div className="pt-6 border-t border-slate-200 dark:border-slate-700 grid grid-cols-2 md:grid-cols-3 gap-4">
        <ActionButton onClick={onGenerateReport} icon={<DownloadIcon className="h-5 w-5 mr-2" />} text="Download PDF" />
        <ActionButton onClick={onEditDetails} icon={<PencilIcon className="h-5 w-5 mr-2" />} text="Edit & Rerun" variant="secondary" />
        <ActionButton onClick={onGoToDashboard} icon={<HomeIcon className="h-5 w-5 mr-2" />} text="Dashboard" variant="secondary" />
      </div>
    </div>
  );
};

const ReportSection: React.FC<{title: string, children: React.ReactNode}> = ({ title, children }) => (
    <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
        <h3 className="text-xl font-semibold text-slate-800 dark:text-white mb-4">{title}</h3>
        {children}
    </div>
);

const InfoItem: React.FC<{label: string, value: string | undefined, fullWidth?: boolean}> = ({ label, value, fullWidth }) => (
    <div className={fullWidth ? 'md:col-span-3' : ''}>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</p>
        <p className="text-slate-700 dark:text-slate-200 mt-1 whitespace-pre-wrap">{value || 'Not provided'}</p>
    </div>
);

const ActionButton: React.FC<{onClick: () => void, icon: React.ReactNode, text: string, variant?: 'primary'|'secondary'}> = ({ onClick, icon, text, variant = 'primary' }) => {
    const baseClasses = "w-full inline-flex items-center justify-center px-4 py-2.5 border text-sm font-medium rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary transition-colors";
    const variantClasses = {
        primary: "border-transparent text-white bg-primary hover:bg-primary-dark",
        secondary: "border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-50 dark:hover:bg-slate-600"
    };
    return (
        <button onClick={onClick} className={`${baseClasses} ${variantClasses[variant]}`}>
            {icon}
            {text}
        </button>
    );
};

const GuidanceCard: React.FC<{title: string, items: string[], icon: React.ReactNode, iconBg: string}> = ({ title, items, icon, iconBg}) => (
    <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-700/50">
        <div className="flex items-center gap-3 mb-3">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${iconBg}`}>
                {icon}
            </div>
            <h4 className="font-semibold text-slate-800 dark:text-white">{title}</h4>
        </div>
        <ul className="space-y-1.5 text-sm text-slate-600 dark:text-slate-300">
            {items.map((item, index) => <li key={index} className="flex items-start"><span className="mr-2 mt-1">•</span><span>{item}</span></li>)}
        </ul>
    </div>
);
