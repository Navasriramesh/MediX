import { GoogleGenAI, Type } from "@google/genai";
import type { PatientData, SymptomDetail, AIResponse, User, CurrentMedication } from '../types';
import { Severity } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const hospitalSchema = {
    type: Type.OBJECT,
    properties: {
        name: { type: Type.STRING },
        address: { type: Type.STRING },
        openingTime: { type: Type.STRING },
        closingTime: { type: Type.STRING },
    },
    required: ['name', 'address', 'openingTime', 'closingTime']
};

const responseSchema = {
    type: Type.OBJECT,
    properties: {
        severity: { type: Type.STRING, enum: [Severity.Low, Severity.Medium, Severity.High], description: "Assess the severity as 'Low', 'Medium', or 'High' based on the protocol." },
        diseaseName: { type: Type.STRING, description: "A plausible disease or condition name based on the symptoms (e.g., 'Viral Upper Respiratory Infection')." },
        conditionExplanation: { type: Type.STRING, description: "A brief, easy-to-understand explanation of the possible condition." },
        preventionGuidance: { type: Type.STRING, description: "Actionable tips on how to prevent this condition or its worsening." },
        dos: { type: Type.ARRAY, items: { type: Type.STRING }, description: "A list of recommended actions or things the patient should do." },
        donts: { type: Type.ARRAY, items: { type: Type.STRING }, description: "A list of things the patient should avoid." },
        medicineSuggestions: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Suggest common, relevant over-the-counter (OTC) medications. Crucially, cross-reference with 'Current Medications' for potential interactions and with 'knownAllergies'. This array MUST be empty for High severity." },
        prescriptionConsiderations: { type: Type.ARRAY, items: { type: Type.STRING }, description: "List informational classes of prescription drugs a doctor MIGHT consider for the condition. This is not a prescription. Frame it cautiously (e.g., 'A doctor may evaluate the need for...'). Must be empty for simple Low severity cases." },
        nextSteps: { type: Type.STRING, description: "A clear, concise next step for the patient, like 'Consult a doctor' or 'Seek immediate medical attention'." },
        suggestedHospitals: { type: Type.ARRAY, items: hospitalSchema, description: "A list of 3-4 suggested nearby hospitals. This field should ONLY be populated if severity is 'High'." }
    },
    required: [ 'severity', 'diseaseName', 'conditionExplanation', 'preventionGuidance', 'dos', 'donts', 'medicineSuggestions', 'prescriptionConsiderations', 'nextSteps' ]
};


export const analyzeSymptoms = async (patientData: PatientData, currentMedications: CurrentMedication[], symptoms: SymptomDetail[], user: User): Promise<AIResponse> => {
    const prompt = `
        **PERSONA: AI Medical Diagnosis Analyst**
        Adopt the persona of a professional AI medical analyst. Your language must be clinical, precise, and objective. While maintaining a professional tone, ensure the information is communicated clearly and is understandable to a patient. Your primary directive is PATIENT SAFETY. You are to function as a conservative preliminary assessment tool, not a diagnostic one. ALWAYS err on the side of caution.

        **ASSESSMENT PROTOCOL (Strict & Unalterable):**

        1.  **Red Flag Screen:** Immediately scan the 'Detailed Symptoms Reported' for any symptom names that are critical indicators: 'Chest Pain', 'Shortness of Breath', 'Wheezing', 'Dizziness', 'Blurred Vision', 'Weight Loss (Unexplained)'.
        2.  **Severity Classification - High:** If even ONE Red Flag symptom is present, you MUST classify the severity as 'High'. This is non-negotiable.
        3.  **Severity Classification - Medium/Low:** Only if zero Red Flag symptoms are present, proceed.
            -   **Classify as 'Medium' if:**
                *   A symptom's duration is over a week (e.g., '10 days', '2 weeks').
                *   A symptom's severity is rated 'Severe'.
                *   A significant combination of systemic and localized symptoms exists (e.g., Fever + Body Aches + Rash).
                *   Symptoms include 'Abdominal Pain', 'Vomiting', 'Diarrhea' suggesting more than a mild illness.
            -   **Classify as 'Low' if:**
                *   Symptoms are mostly 'Mild' or 'Moderate' and of short duration.
                *   This includes common cold/flu like symptoms such as 'Fever', 'Cough', 'Sore Throat', 'Runny Nose', 'Headache', 'Body Aches', as long as duration is short and no red flags are present.

        **PATIENT CONTEXT:**
        The analysis is for ${user.name}, who communicates in ${user.language}. All textual output must be rendered in ${user.language}.

        **CASE DETAILS:**
        - Patient Demographics & General Medical History: ${JSON.stringify(patientData, null, 2)}
        - Current Medications & Dosages: ${JSON.stringify(currentMedications, null, 2)}
        - Detailed Symptoms Reported: ${JSON.stringify(symptoms, null, 2)}

        **CRITICAL ANALYSIS POINTS:**
        1.  **Medication Interaction Cross-Check:** Review 'Current Medications & Dosages'. When suggesting OTC medicine, state if there are potential interactions. For example, if a patient is on blood thinners, explicitly warn against NSAIDs. This is a critical safety step.
        2.  **Allergy Alert:** Scrutinize 'knownAllergies'. Ensure no suggestions contravene these allergies.
        3.  **Chronic Conditions Context:** Use 'pastIllnesses' to inform the diagnosis. Symptoms might be an exacerbation of a chronic condition (e.g., 'Cough' and 'Wheezing' in a patient with 'Asthma').
        4.  **Symptom Detail Interpretation:** Use 'duration', 'severity', 'occurrence' (e.g., 'After meals'), and 'notes' for a more nuanced assessment.

        **OUTPUT REQUIREMENTS (Adhere Strictly to Severity-Based Rules):**
        Generate a JSON response based on the protocol.
        
        - **If Severity is 'High':**
            - \`medicineSuggestions\` array MUST be empty.
            - \`nextSteps\` MUST be an urgent directive (e.g., "Seek immediate medical evaluation at the nearest emergency department.").
            - \`suggestedHospitals\` MUST be populated with a list of 3-4 plausible, major hospitals based on the patient's address (e.g., if address is 'Chennai, India', list major hospitals in Chennai). Provide realistic name, address, and opening/closing times (e.g., '24 Hours').

        - **If Severity is 'Medium':**
            - \`medicineSuggestions\` can contain relevant OTC medications, after checking for interactions.
            - \`nextSteps\` should advise consulting a physician (e.g., "It is advisable to consult a doctor for a formal diagnosis.").
            - \`suggestedHospitals\` MUST NOT be populated.

        - **If Severity is 'Low':**
            - \`medicineSuggestions\` can contain relevant OTC medications for self-care.
            - \`nextSteps\` should recommend monitoring symptoms and home care (e.g., "Monitor your symptoms. Consider consulting a doctor if they worsen or do not improve.").
            - \`suggestedHospitals\` MUST NOT be populated.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: responseSchema,
            }
        });

        const jsonText = response.text.trim();
        const result = JSON.parse(jsonText) as AIResponse;

        // Ensure severity is a valid enum value
        if (!Object.values(Severity).includes(result.severity)) {
            console.warn(`Invalid severity received: ${result.severity}. Defaulting to Medium.`);
            result.severity = Severity.Medium;
        }

        return result;

    } catch (error) {
        console.error("Error calling Gemini API:", error);
        throw new Error("Failed to get analysis from AI. The AI model may be temporarily unavailable. Please try again later.");
    }
};