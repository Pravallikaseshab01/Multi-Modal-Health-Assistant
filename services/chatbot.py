from google import genai
from configs.config import Config
from models_db import User, Report, Prescription


class GeminiChatService:
    def __init__(self):
        if Config.GEMINI_API_KEY:
            self.client = genai.Client(api_key=Config.GEMINI_API_KEY)
            self.model_name = "gemini-2.5-flash"
            print(f"Gemini chatbot initialized with model: {self.model_name}")
        else:
            self.client = None
            print("Warning: GEMINI_API_KEY not found. Chatbot will not function.")

    def get_patient_context(self, user: User, db):
        """
        Fetches relevant patient history from the database and formats it as a string.
        """
        # 1. Basic Info
        context = f"Patient Name: {user.name}\n"
        context += f"Age: {user.age if user.age else 'Unknown'}\n"
        context += f"Gender: {user.gender if user.gender else 'Unknown'}\n\n"

        # 2. Recent Reports (Limit to last 3 for brevity)
        reports = db.query(Report).filter(Report.patient_id == user.id).order_by(Report.created_at.desc()).limit(3).all()
        if reports:
            context += "Recent Medical Reports:\n"
            for r in reports:
                date_str = r.created_at.strftime("%Y-%m-%d")
                context += f"- Date: {date_str}, Diagnosis: {r.prediction}, Risk Score: {r.risk_score:.2f}\n"
                if r.explanation:
                    context += f"  Explanation: {', '.join(r.explanation)}\n"
                if r.recommendations:
                    context += f"  Recommendations: {', '.join(r.recommendations)}\n"
            context += "\n"
        else:
            context += "No medical reports found.\n\n"

        # 3. Active Prescriptions
        prescriptions = db.query(Prescription).filter(Prescription.patient_id == user.id).order_by(Prescription.date_issued.desc()).limit(3).all()
        if prescriptions:
            context += "Active Prescriptions:\n"
            for p in prescriptions:
                meds = ", ".join([f"{m['name']} ({m['dosage']})" for m in p.medications])
                context += f"- Issued: {p.date_issued.strftime('%Y-%m-%d')}: {meds}\n"
            context += "\n"
        else:
            context += "No active prescriptions found.\n\n"

        return context

    def generate_response(self, message: str, user: User, db):
        if not self.client:
            return "I'm sorry, my AI brain is not connected (API Key missing). Please contact support."

        # 1. Build Context
        patient_context = self.get_patient_context(user, db)

        # 2. Construct Prompt
        prompt = f"""
You are a helpful and empathetic AI medical assistant for a cancer diagnosis system.
You are talking to a patient named {user.name}.

Here is the patient's medical context from their records:
{patient_context}

User Query: "{message}"

Instructions:
- Answer the user's question based on their medical context provided above.
- If they ask about their reports, refer to the specific dates and diagnoses in the context.
- If they ask about medications, refer to the prescriptions.
- Be professional, empathetic, and always advise consulting a real doctor for serious concerns.
- Keep the response concise (under 100 words) but informative.
"""
        try:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt
            )
            return response.text
        except Exception as e:
            print(f"Gemini API Error: {e}")
            return "I'm having trouble connecting to the AI service right now. Please try again later."

    def generate_lifestyle_tips(self, user: User, report: Report):
        if not self.client:
            return ["Stay hydrated and maintain a balanced diet.", "Consult your doctor for personalized advice.", "Exercise regularly as per your physical capacity."]

        prompt = f"""
        You are an empathetic medical AI assistant.
        The patient {user.name} has just received a cancer screening report.
        Diagnosis: {report.prediction}
        Risk Score: {report.risk_score}
        Explanation: {', '.join(report.explanation) if report.explanation else 'None'}
        Recommendations: {', '.join(report.recommendations) if report.recommendations else 'None'}
        
        Generate exactly 4 concise and actionable lifestyle tips for this patient based on these results. 
        Format your response as a simple JSON list of strings, e.g. ["tip 1", "tip 2"]. Do not include markdown formatting like ```json. Just the raw array.
        Use gemini-2.5-flash.
        """
        try:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt
            )
            import json
            text = response.text.replace('```json', '').replace('```', '').strip()
            tips = json.loads(text)
            if isinstance(tips, list):
                return tips
            return ["Error parsing tips."]
        except Exception as e:
            print(f"Gemini API Error generating tips: {e}")
            return ["Maintain a balanced diet.", "Exercise regularly.", "Follow up with your doctor."]

    def generate_clinical_recommendations(self, prediction: str, risk_score: float, clinical_text: str, vitals: dict):
        if not self.client:
            return ["Consult Doctor"]

        prompt = f"""
        You are an expert AI oncologist.
        A patient has just received a cancer screening prediction.
        Diagnosis: {prediction}
        Risk Score: {risk_score}
        Clinical Text: {clinical_text}
        Vitals: {vitals}
        
        Provide 2 to 3 concise, personalized actionable recommendations for the patient's next steps.
        Format your response as a simple JSON list of strings. Do not include markdown formatting like ```json.
        Use gemini-2.5-flash.
        """
        try:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt
            )
            import json
            text = response.text.replace('```json', '').replace('```', '').strip()
            recs = json.loads(text)
            if isinstance(recs, list):
                return recs
            return ["Consult Doctor"]
        except Exception as e:
            print(f"Gemini API Error generating recommendations: {e}")
            return ["Consult Doctor"]

    def generate_doctor_treatment_plan(self, patient_info: dict, reports: list, prescriptions: list):
        if not self.client:
            return "AI service unavailable. Please review patient history manually."

        prompt = f"""
        You are an expert Medical AI Assistant designed to help Doctors.
        A doctor is requesting a drafted treatment plan for a patient.
        
        Patient Info: {patient_info}
        Past Reports: {reports}
        Past Prescriptions: {prescriptions}
        
        Analyze the patient history and draft a professional, concise, actionable treatment plan or next steps.
        Format your response in Markdown, using bullet points or short paragraphs. Maintain a clinical, professional tone.
        Keep it under 250 words.
        Use gemini-2.5-flash.
        """
        try:
            response = self.client.models.generate_content(
                model=self.model_name,
                contents=prompt
            )
            return response.text
        except Exception as e:
            print(f"Gemini API Error generating treatment plan: {e}")
            return "Failed to generate treatment plan due to AI service error."
