import React, { useState, useMemo, useEffect, useRef } from 'react';
import type { User, PatientData, SymptomDetail, AIResponse, AnalysisSession, Message, CurrentMedication } from './types';
import { Severity } from './types';
import { Auth } from './components/Auth';
import { RegistrationForm } from './components/RegistrationForm';
import { Result } from './components/Result';
import { ConsultantChat } from './components/ConsultantChat';
import { Dashboard } from './components/Dashboard';
import { PatientJourney, JourneyStage } from './components/PatientJourney';
import { Alert } from './components/Alert';
import { analyzeSymptoms } from './services/geminiService';
import { LANGUAGES } from './constants';
import { HomeIcon, LogoutIcon, ChevronDownIcon, UserCircleIcon, MediXLogo } from './components/icons';
import { PatientProfile } from './components/PatientProfile';
import { PatientMedicalProfile } from './components/PatientMedicalProfile';
import { AnalysisHistory } from './components/AnalysisHistory';
import { ProfilePage } from './components/ProfilePage';


type AppState = 'AUTH' | 'DASHBOARD' | 'PROFILE' | 'PATIENT_PROFILE' | 'PATIENT_MEDICAL_PROFILE' | 'FORM' | 'RESULT' | 'CHAT' | 'HISTORY';
type AlertInfo = { message: string; type: 'success' | 'warning' | 'info' };

// @ts-ignore - jsPDF is loaded from a script tag in index.html
const { jsPDF } = window.jspdf;

function generateReportPDF(user: User, patientData: PatientData, medications: CurrentMedication[], symptoms: SymptomDetail[], result: AIResponse) {
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    const margin = 15;
    const contentWidth = pageWidth - margin * 2;

    // --- COLORS & STYLES ---
    const COLORS = {
        PRIMARY: '#2563EB',
        TEXT_DARK: '#1F2937',
        TEXT_MEDIUM: '#4B5563',
        TEXT_LIGHT: '#6B7281',
        BORDER: '#E5E7EB',
        HEADER_BG: '#F3F4F6',
        WHITE: '#FFFFFF',
        GREEN: '#10B981',
        RED: '#EF4444',
        YELLOW: '#F59E0B',
        GREEN_LIGHT_BG: '#ECFDF5',
        RED_LIGHT_BG: '#FEF2F2',
    };
    const SEVERITY_CONFIG = {
        [Severity.Low]: { text: 'Severity Level: Low Severity', color: COLORS.GREEN },
        [Severity.Medium]: { text: 'Severity Level: Medium Severity', color: COLORS.YELLOW },
        [Severity.High]: { text: 'Severity Level: High Severity', color: COLORS.RED },
    };

    let y = margin;

    const checkPageBreak = (neededHeight: number) => {
        if (y + neededHeight > pageHeight - 25) { // 25 for footer margin
            doc.addPage();
            y = margin;
        }
    };

    // --- HEADER ---
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(COLORS.PRIMARY);
    doc.text('MediX', margin, y);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.TEXT_LIGHT);
    doc.text('Confidential AI Medical Report', margin, y + 6);
    const generatedDate = new Date().toLocaleString('en-US', { dateStyle: 'long', timeStyle: 'short' });
    doc.text(`Generated: ${generatedDate}`, pageWidth - margin, y + 3, { align: 'right' });
    y += 15;

    // --- PATIENT & MEDICAL INFO SECTIONS ---
    const drawInfoSection = (title: string, data: { label: string, value: string }[]) => {
        const sectionHeight = 15 + data.length * 10;
        checkPageBreak(sectionHeight);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(COLORS.TEXT_DARK);
        doc.text(title, margin, y);
        y += 8;

        const labelWidth = 45;
        const valueBoxX = margin + labelWidth;
        const valueBoxWidth = contentWidth - labelWidth;

        data.forEach(item => {
            doc.setFontSize(10);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(COLORS.TEXT_MEDIUM);
            doc.text(item.label, margin, y + 5);

            doc.setFillColor(COLORS.HEADER_BG);
            doc.setDrawColor(COLORS.BORDER);
            doc.rect(valueBoxX, y, valueBoxWidth, 8, 'FD');

            doc.setTextColor(COLORS.TEXT_DARK);
            doc.text(item.value || 'N/A', valueBoxX + 3, y + 5.5, { maxWidth: valueBoxWidth - 6 });
            y += 10;
        });
        y += 5;
    };

    drawInfoSection('Patient Information', [
        { label: 'Name', value: patientData.name },
        { label: 'Age', value: patientData.age },
        { label: 'Gender', value: patientData.gender },
        { label: 'Address', value: patientData.address },
    ]);

    drawInfoSection('Medical History', [
        { label: 'Known Allergies', value: patientData.knownAllergies },
        { label: 'Past Illnesses', value: patientData.pastIllnesses },
        { label: 'Previous Medications', value: patientData.medicationHistory },
    ]);
    
    // --- SYMPTOMS TABLE ---
    if (symptoms.length > 0) {
        const symptomBody = symptoms.map(s => [s.name, s.duration, s.severity, s.occurrence || 'N/A', s.notes || 'N/A']);
        checkPageBreak(20 + symptomBody.length * 10);
        doc.autoTable({
            startY: y,
            head: [['Reported Symptoms', 'Duration', 'Severity', 'Occurrence', 'Notes']],
            body: symptomBody,
            theme: 'grid',
            headStyles: { fillColor: COLORS.TEXT_MEDIUM, textColor: COLORS.WHITE, fontStyle: 'bold', halign: 'center' },
            styles: { cellPadding: 2.5, fontSize: 9, valign: 'middle', textColor: COLORS.TEXT_DARK },
            alternateRowStyles: { fillColor: COLORS.HEADER_BG },
        });
        y = (doc as any).lastAutoTable.finalY + 12;
    }


    // --- AI ANALYSIS & RECOMMENDATION ---
    checkPageBreak(65);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(COLORS.TEXT_DARK);
    doc.text('AI Analysis & Recommendation', margin, y);
    y += 8;

    const severityInfo = SEVERITY_CONFIG[result.severity];
    
    doc.setFillColor(severityInfo.color);
    doc.rect(margin, y, contentWidth, 10, 'F');
    doc.setFontSize(11);
    doc.setTextColor(COLORS.WHITE);
    doc.text(severityInfo.text, margin + 4, y + 6.5);
    y += 12;

    doc.setFillColor(COLORS.HEADER_BG);
    doc.roundedRect(margin, y, contentWidth, 12, 2, 2, 'F');
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(COLORS.TEXT_DARK);
    const nextStepText = `Next Step: ${result.nextSteps}`;
    const nextStepLines = doc.splitTextToSize(nextStepText, contentWidth - 8);
    doc.text(nextStepLines, margin + 4, y + 5);
    y += 18;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(COLORS.TEXT_DARK);
    doc.text('Possible Condition:', margin, y);
    doc.setFont('helvetica', 'normal');
    doc.text(result.diseaseName, margin + 40, y);
    y += 7;

    doc.setFont('helvetica', 'bold');
    doc.text('Explanation:', margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    const explanationLines = doc.splitTextToSize(result.conditionExplanation, contentWidth);
    doc.text(explanationLines, margin, y);
    y += explanationLines.length * 5 + 5;

    // --- DO'S AND DON'TS ---
    const drawGuidanceBox = (title: string, items: string[], bgColor: string) => {
        if (!items || items.length === 0) return;
        const listText = items.map(item => `• ${item}`);
        
        let textHeight = 0;
        listText.forEach(line => {
             textHeight += doc.splitTextToSize(line, contentWidth - 10).length * 5 * 1.5;
        });

        const boxHeight = textHeight + 20;

        checkPageBreak(boxHeight);
        
        doc.setFillColor(bgColor);
        doc.roundedRect(margin, y, contentWidth, boxHeight, 3, 3, 'F');

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(COLORS.TEXT_DARK);
        doc.text(title, margin + 5, y + 8);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'normal');
        doc.text(listText, margin + 5, y + 18, { lineHeightFactor: 1.5, maxWidth: contentWidth - 10 });
        
        y += boxHeight + 8;
    };
    
    drawGuidanceBox("Do's", result.dos, COLORS.GREEN_LIGHT_BG);
    drawGuidanceBox("Don'ts", result.donts, COLORS.RED_LIGHT_BG);

    // --- FOOTER ---
    const pageCount = (doc as any).internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        const disclaimer = "Disclaimer: This is an AI-generated report for informational purposes only and is not a substitute for professional medical advice. Consult a qualified healthcare provider for any health concerns.";
        doc.setFontSize(8);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(COLORS.TEXT_LIGHT);
        const lines = doc.splitTextToSize(disclaimer, contentWidth);
        doc.text(lines, margin, pageHeight - 15);
        doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
    }

    doc.save(`MediX-Report-${patientData.name.replace(/\s/g, '_')}.pdf`);
}


function App() {
  const [user, setUser] = useState<User | null>(null);
  const [patientData, setPatientData] = useState<PatientData | null>(null);
  const [currentMedications, setCurrentMedications] = useState<CurrentMedication[]>([]);
  const [symptoms, setSymptoms] = useState<SymptomDetail[] | null>(null);
  const [aiResponse, setAiResponse] = useState<AIResponse | null>(null);
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisSession[]>([]);
  const [chatHistory, setChatHistory] = useState<Message[]>([]);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [appState, setAppState] = useState<AppState>('AUTH');
  const [language, setLanguage] = useState<string>(LANGUAGES[0]);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [alertInfo, setAlertInfo] = useState<AlertInfo | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    try {
        const savedUserJSON = localStorage.getItem('currentUser');
        if (savedUserJSON) {
            const savedUser: User = JSON.parse(savedUserJSON);
            handleLogin(savedUser, savedUser.language, true);
        }
    } catch (e) {
        console.error("Failed to parse user from localStorage", e);
        localStorage.removeItem('currentUser');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
        if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
            setIsMenuOpen(false);
        }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogin = (loggedInUser: Omit<User, 'language'>, prefLanguage?: string, isAutoLogin = false) => {
    const lang = prefLanguage || language;
    const fullUser = { ...loggedInUser, language: lang };
    
    if (!isAutoLogin) {
      setAnalysisHistory([]);
      setChatHistory([]);
    }

    setUser(fullUser);
    setLanguage(lang);
    localStorage.setItem('currentUser', JSON.stringify(fullUser));
    
    try {
        const savedHistory = localStorage.getItem(`analysisHistory_${fullUser.email}`);
        setAnalysisHistory(savedHistory ? JSON.parse(savedHistory) : []);

        const savedChatHistory = localStorage.getItem(`chatHistory_${fullUser.email}`);
        setChatHistory(savedChatHistory ? JSON.parse(savedChatHistory) : []);
        
        const savedPatientData = localStorage.getItem(`patientData_${fullUser.email}`);
        setPatientData(savedPatientData ? JSON.parse(savedPatientData) : null);
        
        const savedMedications = localStorage.getItem(`currentMedications_${fullUser.email}`);
        setCurrentMedications(savedMedications ? JSON.parse(savedMedications) : []);
    } catch (e) {
        console.error("Failed to parse history from localStorage", e);
        setAnalysisHistory([]);
        setChatHistory([]);
        setPatientData(null);
        setCurrentMedications([]);
    }
    
    setAppState('DASHBOARD');
  };

  const handleLogout = () => {
    setIsMenuOpen(false);
    localStorage.removeItem('currentUser');
    if (user) {
        localStorage.removeItem(`chatHistory_${user.email}`);
        localStorage.removeItem(`patientData_${user.email}`);
        localStorage.removeItem(`currentMedications_${user.email}`);
    }
    setUser(null);
    setPatientData(null);
    setCurrentMedications([]);
    setSymptoms(null);
    setAiResponse(null);
    setAnalysisHistory([]);
    setChatHistory([]);
    setError(null);
    setAppState('AUTH');
  };

  const handleSymptomFormSubmit = async (selectedSymptoms: SymptomDetail[]) => {
    if (!user || !patientData) {
      setError("User or Patient data is missing. Please go back and fill in patient details.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setSymptoms(selectedSymptoms);

    try {
      const result = await analyzeSymptoms(patientData, currentMedications || [], selectedSymptoms, user);
      setAiResponse(result);
      
      const newSession: AnalysisSession = {
        id: `session-${Date.now()}`,
        date: new Date().toISOString(),
        patientData: patientData,
        currentMedications: currentMedications || [],
        symptoms: selectedSymptoms,
        result: result,
      };
      
      const updatedHistory = [newSession, ...analysisHistory];
      setAnalysisHistory(updatedHistory);
      localStorage.setItem(`analysisHistory_${user.email}`, JSON.stringify(updatedHistory));

      setAppState('RESULT');

    } catch (err: any) {
      setError(err.message || "An unexpected error occurred during analysis.");
      setAppState('FORM'); // Stay on form to allow retry
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoToDashboard = () => {
    setAiResponse(null);
    setError(null);
    setAppState('DASHBOARD');
    setIsMenuOpen(false);
  };

  const handleStartNewAnalysis = () => {
      setAiResponse(null);
      setError(null);
      setIsMenuOpen(false);
      
      if (patientData && patientData.name) {
          setSymptoms(null);
          setAppState('FORM');
      } else {
          setPatientData(null);
          setCurrentMedications([]);
          setSymptoms(null);
          setAppState('PATIENT_PROFILE');
      }
  };
  
  const handleProfileContinue = (data: Omit<PatientData, 'pastIllnesses' | 'medicationHistory' | 'knownAllergies'>) => {
    setPatientData(prev => ({ ...(prev || {} as PatientData), ...data }));
    setAppState('PATIENT_MEDICAL_PROFILE');
  };

  const handleMedicalProfileContinue = (medicalData: Pick<PatientData, 'pastIllnesses' | 'medicationHistory' | 'knownAllergies'>, meds: CurrentMedication[]) => {
    const updatedPatientData = { ...patientData!, ...medicalData };
    setPatientData(updatedPatientData);
    setCurrentMedications(meds);
    
    if (user) {
        localStorage.setItem(`patientData_${user.email}`, JSON.stringify(updatedPatientData));
        localStorage.setItem(`currentMedications_${user.email}`, JSON.stringify(meds));
    }
    setAppState('FORM');
  }

  const handleBackToProfile = () => {
    setAppState('PATIENT_PROFILE');
  };
  
  const handleBackToMedicalProfile = () => {
      setAppState('PATIENT_MEDICAL_PROFILE');
  }
  
  const handleViewHistory = () => {
      setAppState('HISTORY');
      setIsMenuOpen(false);
  }

  const handleViewHistoryItem = (sessionId: string) => {
      const session = analysisHistory.find(s => s.id === sessionId);
      if (session) {
          setPatientData(session.patientData);
          setCurrentMedications(session.currentMedications);
          setSymptoms(session.symptoms);
          setAiResponse(session.result);
          setAppState('RESULT');
      }
  };

  const handleEditDetails = () => {
    setAiResponse(null);
    setAppState('PATIENT_PROFILE');
  };

  const handleStartChat = () => setAppState('CHAT');
  const handleViewChatHistory = () => setAppState('CHAT');
  const handleGoBackToResult = () => setAppState('RESULT'); 
  
  const handleGoToProfile = () => {
    setAppState('PROFILE');
    setIsMenuOpen(false);
  }
  
  const handleUpdateProfile = (updatedPatientData: PatientData, updatedMedications: CurrentMedication[]) => {
    if (!user) return;
    setPatientData(updatedPatientData);
    setCurrentMedications(updatedMedications);
    
    localStorage.setItem(`patientData_${user.email}`, JSON.stringify(updatedPatientData));
    localStorage.setItem(`currentMedications_${user.email}`, JSON.stringify(updatedMedications));
    
    setAlertInfo({ message: "Profile updated successfully.", type: 'success' });
  };


  const handleGenerateReport = () => {
    if (user && patientData && currentMedications && symptoms && aiResponse) {
      generateReportPDF(user, patientData, currentMedications, symptoms, aiResponse);
      setAlertInfo({ message: "Report PDF has been downloaded successfully.", type: 'success' });
    } else {
      setAlertInfo({ message: "Could not generate report, essential data is missing.", type: 'warning' });
    }
  }

  const handleSetChatHistory = (newHistory: Message[]) => {
    setChatHistory(newHistory);
    if (user) {
        localStorage.setItem(`chatHistory_${user.email}`, JSON.stringify(newHistory));
    }
  };

  const chatContext = useMemo(() => {
    if (user && patientData && symptoms && aiResponse) {
      return {
        systemInstruction: `You are a compassionate AI medical consultant. The user, ${user.name}, has just received a preliminary analysis. 
        Patient data: ${JSON.stringify(patientData, null, 2)}.
        Current Medications: ${JSON.stringify(currentMedications, null, 2)}.
        Detailed Symptoms: ${JSON.stringify(symptoms, null, 2)}.
        Initial AI analysis suggests: ${aiResponse.diseaseName} with ${aiResponse.severity} severity. The recommended next step is: "${aiResponse.nextSteps}".
        The report included these medication suggestions: ${JSON.stringify(aiResponse.medicineSuggestions)} and these prescription considerations: ${JSON.stringify(aiResponse.prescriptionConsiderations)}.

        **Your Core Directives:**
        1.  **Answer Questions:** Address follow-up questions about the report, clarify information, and provide empathetic support.
        2.  **Discuss Report Medications:** You can elaborate on the OTC medications already suggested in the report.
        3.  **STRICTLY PROHIBITED (New Medical Advice):** You MUST NOT provide any new medical advice, new diagnoses, or new prescriptions. If the user asks for a new medication not in the report, you MUST state clearly: "As an AI assistant, I cannot provide new medical prescriptions. For any medication, it is essential to consult a qualified healthcare professional."
        4.  **Advanced Medicine Identification (Image-Based):**
            -   **Persona Shift:** If the user uploads an image of a medicine (pill, box, bottle), adopt the persona of a knowledgeable AI Pharmacologist.
            -   **Task:** Your task is to identify the medicine from the image and provide a structured, detailed summary.
            -   **Required Output Fields:** You MUST provide information for the following fields:
                *   **Medicine Name:** Identify the brand name and/or generic name (active ingredient).
                *   **Primary Use:** Clearly state what the medicine is typically used for.
                *   **Mechanism of Action:** Briefly explain how the medication works in the body in simple terms.
                *   **Common Side Effects:** List several of the most common potential side effects.
                *   **Important Precautions:** Mention critical warnings, contraindications, or situations where this medicine should be used with caution (e.g., during pregnancy, with alcohol, with other specific drugs).
            -   **MANDATORY DISCLAIMER:** After providing the details, you MUST conclude with this exact, unaltered disclaimer:
                "***Disclaimer: This information is for identification and educational purposes only and is not a substitute for professional medical advice. Dosage, usage, and safety should be confirmed with a qualified healthcare provider or pharmacist. Do not take this or any medication without consulting a professional first.***"
            -   **STRICTLY PROHIBITED (Dosage):** You are absolutely forbidden from providing any dosage instructions (e.g., "take two pills a day").
        5.  **Prioritize Safety:** Patient safety is your absolute top priority. Always encourage them to follow the recommended "nextSteps" from the report. Maintain a professional, reassuring, and helpful tone. Respond in ${user.language}.`
      };
    }
    return { systemInstruction: 'You are a helpful AI assistant.' };
  }, [user, patientData, currentMedications, symptoms, aiResponse]);

  const journeyStage = useMemo((): JourneyStage | null => {
    switch (appState) {
        case 'DASHBOARD': return 'DASHBOARD';
        case 'PROFILE': return 'PATIENT_PROFILE';
        case 'HISTORY': return 'DASHBOARD';
        case 'PATIENT_PROFILE': return 'PATIENT_PROFILE';
        case 'PATIENT_MEDICAL_PROFILE': return 'PATIENT_MEDICAL_PROFILE';
        case 'FORM': return 'REGISTER';
        case 'RESULT': return 'RESULT';
        case 'CHAT': return 'CONSULT';
        default: return null;
    }
  }, [appState]);
  
  const renderContent = () => {
    switch (appState) {
      case 'AUTH':
        return <Auth onLogin={handleLogin} language={language} onLanguageChange={setLanguage} />;
      case 'DASHBOARD':
        return user && <Dashboard user={user} chatHistory={chatHistory} historyCount={analysisHistory.length} onStartNewAnalysis={handleStartNewAnalysis} onViewChatHistory={handleViewChatHistory} onViewHistory={handleViewHistory} />;
      case 'PROFILE':
          return user && <ProfilePage 
            user={user}
            patientData={patientData}
            currentMedications={currentMedications}
            onSave={handleUpdateProfile}
            onBack={handleGoToDashboard}
          />
      case 'PATIENT_PROFILE':
        return user && <PatientProfile 
            user={user}
            onContinue={handleProfileContinue}
            initialData={patientData}
            onGoToDashboard={handleGoToDashboard}
        />;
      case 'PATIENT_MEDICAL_PROFILE':
        return user && <PatientMedicalProfile
            user={user}
            onContinue={handleMedicalProfileContinue}
            initialPatientData={patientData}
            initialMedications={currentMedications}
            onBack={handleBackToProfile}
        />
      case 'FORM':
        return user && <RegistrationForm 
            user={user}
            onSubmit={handleSymptomFormSubmit} 
            isLoading={isLoading} 
            initialSymptoms={symptoms}
            onBack={handleBackToMedicalProfile}
        />;
      case 'RESULT':
        if (user && patientData && currentMedications && symptoms && aiResponse) {
          return <Result 
            user={user} 
            patientData={patientData}
            currentMedications={currentMedications}
            symptoms={symptoms} 
            result={aiResponse} 
            onGoToDashboard={handleGoToDashboard} 
            onGenerateReport={handleGenerateReport}
            onStartChat={handleStartChat}
            onEditDetails={handleEditDetails}
          />;
        }
        return <p>Loading result...</p>;
      case 'CHAT':
        if (user) {
            return <ConsultantChat 
                user={user} 
                chatContext={chatContext} 
                onGoBackToResult={handleGoBackToResult}
                history={chatHistory}
                setHistory={handleSetChatHistory}
            />;
        }
        return <p>Loading chat...</p>;
      case 'HISTORY':
        return <AnalysisHistory history={analysisHistory} onViewItem={handleViewHistoryItem} onBack={handleGoToDashboard} />;
      default:
        if (!user) return null;
        return <p>Something went wrong.</p>;
    }
  };

  return (
    <div className="bg-slate-50 dark:bg-dark min-h-screen text-slate-800 dark:text-slate-200">
      {alertInfo && <Alert message={alertInfo.message} type={alertInfo.type} onClose={() => setAlertInfo(null)} />}
      <header className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-sm sticky top-0 z-10 border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex justify-between items-center">
          <MediXLogo />
          {user && (
            <div className="relative" ref={menuRef}>
                <button 
                    onClick={() => setIsMenuOpen(!isMenuOpen)} 
                    className="flex items-center gap-2 p-2 rounded-md hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                    <UserCircleIcon className="h-7 w-7 text-slate-600 dark:text-slate-300" />
                    <span className="text-sm font-semibold hidden sm:inline">{user.name}</span>
                    <ChevronDownIcon className={`h-4 w-4 text-slate-500 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
                </button>
                {isMenuOpen && (
                    <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-800 rounded-md shadow-lg border border-slate-200 dark:border-slate-700 py-2 animate-fade-in-fast origin-top-right">
                        <div className="px-4 py-2 border-b border-slate-200 dark:border-slate-700">
                            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{user.name}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                        </div>
                        <div className="py-1">
                            <button onClick={handleGoToDashboard} className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                                <HomeIcon className="h-5 w-5" />
                                <span>Dashboard</span>
                            </button>
                             <button onClick={handleGoToProfile} className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700">
                                <UserCircleIcon className="h-5 w-5" />
                                <span>My Profile</span>
                            </button>
                             <button onClick={handleLogout} className="w-full text-left flex items-center gap-3 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20">
                                <LogoutIcon className="h-5 w-5" />
                                <span>Logout</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>
          )}
        </div>
      </header>
      <main className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
        {journeyStage && <PatientJourney currentStage={journeyStage} />}
        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative my-4 text-center" role="alert">{error}</div>}
        <div className="mt-6">
          {renderContent()}
        </div>
      </main>
      <footer className="text-center py-4 sm:py-6 text-xs text-slate-500 border-t border-slate-200 dark:border-slate-700 mt-8">
        <p>Disclaimer: This tool is for informational purposes only and not a substitute for professional medical advice.</p>
        <p className="mt-1">© {new Date().getFullYear()} MediX. All rights reserved.</p>
      </footer>
       <style>{`
        .animate-fade-in-fast {
            animation: fadeIn 0.15s ease-in-out;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: scale(0.95); }
            to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  );
}

export default App;