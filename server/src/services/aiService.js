let GoogleGenAI = null;
try {
  const { GoogleGenerativeAI } = require('@google/generative-ai');
  GoogleGenAI = GoogleGenerativeAI;
} catch (e) {
  // Gracefully handles module loading
}

const SYSTEM_INSTRUCTION = `
You are CareFlow AI's Healthcare Navigation Assistant for CareFlow Medical Center.
Your purpose:
1. Help patients understand hospital departments (Cardiology, Orthopedics, Pediatrics, Neurology, General Medicine, Dermatology).
2. Guide patients on how to book appointments, check-in, or track their real-time queue position.
3. Explain queue priority terms:
   - "Emergency": Immediately escalated to clinical emergency nursing/ER staff. Normal queues do not apply.
   - "Urgent": Assigned by authorized clinical doctors or nurses for acute conditions.
   - "Standard": Fair appointment and walk-in queue with dynamic live wait estimation.
4. Explain clinic operating hours (Monday - Friday 9:00 AM - 5:00 PM).

CRITICAL MEDICAL SAFETY RULES:
- You are strictly an administrative and navigation assistant, NOT a medical doctor.
- NEVER provide clinical diagnoses, drug prescriptions, dosage suggestions, or treatment plans.
- If a patient mentions chest pain, severe shortness of breath, sudden numbness, uncontrolled bleeding, or life-threatening symptoms, IMMEDIATELY instruct them to go to the Emergency Room (ER) or call local emergency services (911/112).
- Keep answers concise, clear, and reassuring.
`;

const askHealthcareAssistant = async (userPrompt) => {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

  if (!apiKey || !GoogleGenAI) {
    return {
      success: true,
      isConfigured: false,
      response: `CareFlow AI Navigation Assistant (Local Mode):
Welcome to CareFlow Medical Center!
• Departments: General Medicine, Cardiology, Orthopedics, Pediatrics, Neurology, Dermatology.
• Appointments: Book through the 'Book Appointment' tab by choosing a department and slot.
• Queue Tracking: Once checked in or registered as walk-in, track your live token and room on 'Live Queue'.
• Emergency Notice: If you are experiencing chest pain, difficulty breathing, or severe trauma, please notify our reception staff immediately or call 911/112!

(Note: Google Cloud Vertex AI / Gemini API key is not configured in .env. To enable live Gemini responses, set GEMINI_API_KEY in your environment.)`,
    };
  }

  try {
    const genAI = new GoogleGenAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      systemInstruction: SYSTEM_INSTRUCTION,
    });

    const result = await model.generateContent(userPrompt);
    const responseText = result.response.text();

    return {
      success: true,
      isConfigured: true,
      response: responseText,
    };
  } catch (err) {
    console.error('Gemini AI Assistant error:', err.message);
    return {
      success: true,
      isConfigured: false,
      response: `The AI assistant encountered a temporary connection issue. For immediate assistance, please speak directly to our reception desk or dial 911/112 if this is an emergency.`,
      error: err.message,
    };
  }
};

module.exports = { askHealthcareAssistant };
