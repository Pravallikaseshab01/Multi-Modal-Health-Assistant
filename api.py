from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends, status
from fastapi.responses import Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta, datetime
import torch
from PIL import Image
import io
import json
import random
from typing import Optional

# Import project modules
from models.multimodal_model import MultimodalCancerModel
from symbolic.rule_engine import RuleEngine
from configs.config import Config
from utils.model_loader import ExternalModelWrapper
from services.chatbot import GeminiChatService
from services.pdf_generator import ReportPDFGenerator, PrescriptionPDFGenerator

# DB & Auth
from database import engine, get_db, Base
from models_db import User, Report, Prescription, ChatMessage, DirectMessage
import auth

# Initialize Tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="NSSC Multimodal Cancer Diagnosis API")

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Model Loading ---
device = Config.DEVICE
try:
    model = MultimodalCancerModel()
    model.to(device)
    model.eval()
    print("Multimodal model loaded.")
except Exception as e:
    print(f"Warning: Model load failed (using mock for dev): {e}")
    model = None

# --- External Specialist Models ---
external_models = {}
for name, path in Config.MODEL_PATHS.items():
    try:
        external_models[name] = ExternalModelWrapper(path, name)
        print(f"Loaded external model: {name}")
    except Exception as e:
        print(f"Warning: Failed to load {name}: {e}")

rule_engine = RuleEngine()
chat_service = GeminiChatService()
pdf_generator = ReportPDFGenerator()
prescription_pdf_generator = PrescriptionPDFGenerator()

# --- Preprocessing ---
from torchvision import transforms
transform = transforms.Compose([
    transforms.Resize((Config.IMAGE_SIZE, Config.IMAGE_SIZE)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

# --- Auth Endpoints ---

@app.post("/auth/register")
def register_user(
    email: str = Form(...), 
    password: str = Form(...), 
    name: str = Form(...),
    role: str = Form("patient"),
    age: int = Form(None),
    gender: str = Form(None),
    db: Session = Depends(get_db)
):
    db_user = db.query(User).filter(User.email == email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    hashed_password = auth.get_password_hash(password)
    new_user = User(
        email=email, 
        hashed_password=hashed_password, 
        name=name, 
        role=role,
        age=age,
        gender=gender
    )
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "User created successfully"}

@app.post("/auth/login")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == form_data.username).first()
    if not user or not auth.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email, "role": user.role}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "user": {"name": user.name, "role": user.role, "id": user.id}}

@app.post("/auth/google")
def google_login(
    email: str = Form(...),
    name: str = Form(...),
    photoUrl: str = Form(None),
    role: str = Form("patient"),
    db: Session = Depends(get_db)
):
    # Check if user exists
    user = db.query(User).filter(User.email == email).first()
    
    if not user:
        # Create new user automatically
        # Generate a random password since they use Google
        import secrets
        random_password = secrets.token_urlsafe(16)
        hashed_password = auth.get_password_hash(random_password)
        
        user = User(
            email=email,
            hashed_password=hashed_password,
            name=name,
            role=role,
            age=None, # To be filled later
            gender=None
        )
        db.add(user)
        db.commit()
        db.refresh(user)
    
    # Generate Token
    access_token_expires = timedelta(minutes=auth.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = auth.create_access_token(
        data={"sub": user.email, "role": user.role}, expires_delta=access_token_expires
    )
    
    return {"access_token": access_token, "token_type": "bearer", "user": {"name": user.name, "role": user.role, "id": user.id}}

# --- Doctor Endpoints ---

@app.get("/doctor/patients")
def get_patients(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get all patients
    patients = db.query(User).filter(User.role == "patient").all()
    
    patient_list = []
    for p in patients:
        # Get latest report for risk score
        last_report = db.query(Report).filter(Report.patient_id == p.id).order_by(Report.created_at.desc()).first()
        
        patient_list.append({
            "id": p.id,
            "name": p.name,
            "age": p.age,
            "gender": p.gender,
            "last_prediction": last_report.prediction if last_report else "N/A",
            "last_risk": last_report.risk_score if last_report else 0.0
        })
        
    return patient_list

@app.get("/doctors")
def get_doctors(db: Session = Depends(get_db)):
    doctors = db.query(User).filter(User.role == "doctor").all()
    doctor_list = []
    for d in doctors:
        doctor_list.append({
            "id": d.id,
            "name": d.name,
            "specialty": d.specialty or "Specialist",
            "fee": d.fee or 150.0,
        })
    return doctor_list

@app.post("/doctor/prescribe")
def issue_prescription(
    patient_id: int = Form(...),
    medication_name: str = Form(...),
    dosage: str = Form(...),
    notes: str = Form(...),
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    new_presc = Prescription(
        patient_id=patient_id,
        doctor_id=current_user.id,
        medications=[{"name": medication_name, "dosage": dosage}],
        notes=notes
    )
    db.add(new_presc)
    db.commit()
    return {"message": "Prescription issued successfully"}

@app.post("/appointments/book")
def book_appointment(
    doctor_id: int = Form(...),
    date: str = Form(...),
    time: str = Form(...),
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    from models_db import Appointment
    new_apt = Appointment(
        patient_id=current_user.id,
        doctor_id=doctor_id,
        date=date,
        time=time
    )
    db.add(new_apt)
    db.commit()
    return {"message": "Appointment booked successfully"}

@app.get("/appointments")
def get_appointments(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    from models_db import Appointment
    if current_user.role == "doctor":
        apts = db.query(Appointment).filter(Appointment.doctor_id == current_user.id).all()
        result = []
        for apt in apts:
            pat = db.query(User).filter(User.id == apt.patient_id).first()
            result.append({
                "id": apt.id,
                "patient_name": pat.name if pat else "Unknown Patient",
                "patient_id": pat.id if pat else None,
                "date": apt.date,
                "time": apt.time,
                "status": apt.status
            })
        return result
    else:
        apts = db.query(Appointment).filter(Appointment.patient_id == current_user.id).all()
        result = []
        for apt in apts:
            doc = db.query(User).filter(User.id == apt.doctor_id).first()
            result.append({
                "id": apt.id,
                "doctor_name": doc.name if doc else "Unknown Doctor",
                "specialty": doc.specialty if doc else "Specialist",
                "doctor_id": doc.id if doc else None,
                "date": apt.date,
                "time": apt.time,
                "status": apt.status
            })
        return result

@app.post("/doctor/generate_plan")
def generate_treatment_plan(
    patient_id: int = Form(...),
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    patient = db.query(User).filter(User.id == patient_id).first()
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found")
        
    reports = db.query(Report).filter(Report.patient_id == patient_id).all()
    prescriptions = db.query(Prescription).filter(Prescription.patient_id == patient_id).all()
    
    patient_info = {"name": patient.name, "age": getattr(patient, 'age', 'Unknown'), "gender": getattr(patient, 'gender', 'Unknown')}
    report_data = [{"date": r.created_at, "prediction": r.prediction, "risk": r.risk_score} for r in reports]
    rx_data = [{"date": getattr(rx, 'date_issued', 'Unknown'), "meds": [m["name"] for m in rx.medications]} for rx in prescriptions]
    
    plan = chat_service.generate_doctor_treatment_plan(patient_info, report_data, rx_data)
    
    return {"treatment_plan": plan}

# --- Admin Endpoints ---

@app.get("/admin/users")
def get_all_users(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    users = db.query(User).all()
    return [{"id": u.id, "name": u.name, "email": u.email, "role": u.role, "specialty": u.specialty, "fee": u.fee} for u in users]

@app.post("/admin/users")
def admin_create_user(
    email: str = Form(...),
    password: str = Form(...),
    name: str = Form(...),
    role: str = Form(...),
    specialty: str = Form(None),
    fee: float = Form(None),
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email already exists")
    
    hashed_password = auth.get_password_hash(password)
    new_user = User(
        email=email,
        hashed_password=hashed_password,
        name=name,
        role=role,
        specialty=specialty,
        fee=fee
    )
    db.add(new_user)
    db.commit()
    return {"message": "User created successfully"}

@app.delete("/admin/users/{user_id}")
def admin_delete_user(user_id: int, current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    return {"message": "User deleted"}

# --- Patient Data Endpoints ---

@app.get("/history")
def get_history(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    # If doctor, show all? For now, restrict to own history or if doctor, maybe all reports.
    # Prototype: User sees own history.
    reports = db.query(Report).filter(Report.patient_id == current_user.id).all()
    return reports

@app.get("/prescriptions")
def get_prescriptions(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    prescriptions = db.query(Prescription).filter(Prescription.patient_id == current_user.id).all()
    # If no prescriptions, generate a welcome one
    if not prescriptions:
        # Create a dummy welcome message/prescription
        dummy = Prescription(
            patient_id=current_user.id,
            medications=[{"name": "General Health Check", "dosage": "Once a year"}],
            notes="Welcome to the system. No active prescriptions found."
        )
        db.add(dummy)
        db.commit()
        db.refresh(dummy)
        return [dummy]
    return prescriptions

@app.get("/lifestyle_tips")
def get_dynamic_lifestyle_tips(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    last_report = db.query(Report).filter(Report.patient_id == current_user.id).order_by(Report.created_at.desc()).first()
    
    if not last_report:
        return ["Please take a test first to get customized lifestyle recommendations."]
    
    tips = chat_service.generate_lifestyle_tips(current_user, last_report)
    return tips

# --- Analysis Endpoint (Protected) ---

@app.post("/predict")
async def predict(
    image: UploadFile = File(...),
    clinical_text: str = Form(...),
    hr: int = Form(...),
    bp_sys: int = Form(...),
    bp_dia: int = Form(...),
    cancer_type: Optional[str] = Form("General"),
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        # Use user profile for age/gender if available, else default
        age = current_user.age if current_user.age else 45
        gender_str = current_user.gender if current_user.gender else "Male"
        
        # Process Image
        image_bytes = await image.read()
        pil_image = Image.open(io.BytesIO(image_bytes)).convert('RGB')
        
        image_tensor = transform(pil_image).unsqueeze(0).to(device)
        gender_val = 1 if gender_str == "Male" else 0
        vitals_tensor = torch.tensor([[age, gender_val, hr, bp_sys, bp_dia]], dtype=torch.float32).to(device)

        # --- Specialist Model Detection ---
        image_only_confidence = 0.0
        external_prob_tensor = None
        specialist_used = cancer_type if cancer_type != "General" else None

        if specialist_used and specialist_used in external_models:
            ext_model = external_models[specialist_used]
            image_only_confidence = ext_model.predict(pil_image)
            external_prob_tensor = torch.tensor([[image_only_confidence]], dtype=torch.float32).to(device)

        # --- Multimodal Fusion ---
        if model:
            with torch.no_grad():
                logits, attn_weights = model(
                    image_tensor, [clinical_text], vitals_tensor,
                    external_img_prob=external_prob_tensor
                )
                probs = torch.softmax(logits, dim=1)
                multimodal_prob = probs[0][1].item()
                attn = attn_weights.squeeze().cpu().numpy().tolist()
        else:
            multimodal_prob = random.random()
            attn = [0.33, 0.33, 0.33]

        # --- Determine final cancer probability ---
        # When a specialist model is used, trust its image analysis
        # When General mode, use the multimodal fusion result
        if specialist_used:
            # Specialist image confidence is the primary signal
            cancer_prob = image_only_confidence
        else:
            cancer_prob = multimodal_prob
            image_only_confidence = multimodal_prob

        # Symbolic Rule Engine
        vitals_dict = {'age': age, 'bp_sys': bp_sys, 'bp_dia': bp_dia}
        symbolic_result = rule_engine.apply_rules(cancer_prob, vitals_dict, clinical_text)

        if "recommendations" not in symbolic_result:
            symbolic_result["recommendations"] = ["Consult Doctor"]

        # Final prediction label based on cancer probability
        if specialist_used:
            final_prediction = "High Risk / Positive" if cancer_prob >= 0.5 else "Low Risk / Negative"
            final_risk = round(cancer_prob, 4)
        else:
            final_prediction = symbolic_result['final_prediction']
            final_risk = symbolic_result['risk_score']

        dynamic_recommendations = chat_service.generate_clinical_recommendations(
            prediction=final_prediction, 
            risk_score=final_risk, 
            clinical_text=clinical_text,
            vitals=vitals_dict
        )

        # Save Report to DB
        new_report = Report(
            patient_id=current_user.id,
            clinical_text=clinical_text,
            vitals={"hr": hr, "bp": f"{bp_sys}/{bp_dia}"},
            prediction=final_prediction,
            risk_score=final_risk,
            explanation=symbolic_result['explanation'],
            recommendations=dynamic_recommendations
        )
        db.add(new_report)
        db.commit()

        return {
            "prediction": final_prediction,
            "risk_score": final_risk,
            "image_confidence": round(image_only_confidence, 4),
            "multimodal_confidence": round(multimodal_prob, 4),
            "specialist_model": specialist_used or "General (Multimodal)",
            "explanation": symbolic_result['explanation'],
            "recommendations": dynamic_recommendations,
            "attention_weights": {"Image": attn[0], "Text": attn[1], "Vitals": attn[2]}
        }

    except Exception as e:
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

# --- Chatbot Endpoint ---

@app.post("/chat")
def chat(
    message: str = Form(...),
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Save user message
    user_msg = ChatMessage(patient_id=current_user.id, content=message, sender="user")
    db.add(user_msg)
    
    # Generate Response using Gemini
    response_text = chat_service.generate_response(message, current_user, db)

    # Save bot response
    bot_msg = ChatMessage(patient_id=current_user.id, content=response_text, sender="bot")
    db.add(bot_msg)
    db.commit()
    
    return {"response": response_text}

@app.get("/chat_history")
def get_chat_history(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    msgs = db.query(ChatMessage).filter(ChatMessage.patient_id == current_user.id).order_by(ChatMessage.timestamp).all()
    return msgs

@app.post("/reports/{report_id}/explain")
def explain_report(
    report_id: int,
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    if report.patient_id != current_user.id and current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Not authorized")
        
    prompt = f"Explain this cancer analysis result in simple, non-medical terms: Diagnosis: {report.prediction}, Confidence/Risk: {report.risk_score}. Context: {', '.join(report.explanation)}"
    
    response_text = chat_service.generate_response(prompt, current_user, db)
    return {"explanation": response_text}

# --- Messaging Endpoints ---

@app.post("/messages/send")
def send_message(
    receiver_id: int = Form(...),
    content: str = Form(...),
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    new_msg = DirectMessage(
        sender_id=current_user.id,
        receiver_id=receiver_id,
        content=content
    )
    db.add(new_msg)
    db.commit()
    return {"message": "Message sent"}

@app.get("/messages/unread")
def get_total_unread(current_user: User = Depends(auth.get_current_user), db: Session = Depends(get_db)):
    count = db.query(DirectMessage).filter(
        DirectMessage.receiver_id == current_user.id, 
        DirectMessage.is_read == False
    ).count()
    return {"unread_count": count}

@app.get("/messages/recent/chats")
def get_recent_conversations(
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Find all users I have messaged or who messaged me
    sent_to = db.query(DirectMessage.receiver_id).filter(DirectMessage.sender_id == current_user.id).distinct().all()
    received_from = db.query(DirectMessage.sender_id).filter(DirectMessage.receiver_id == current_user.id).distinct().all()
    
    user_ids = set([u[0] for u in sent_to] + [u[0] for u in received_from])
    
    chats = []
    for uid in user_ids:
        # Get user details and last message
        user = db.query(User).filter(User.id == uid).first()
        last_msg = db.query(DirectMessage).filter(
            ((DirectMessage.sender_id == current_user.id) & (DirectMessage.receiver_id == uid)) |
            ((DirectMessage.sender_id == uid) & (DirectMessage.receiver_id == current_user.id))
        ).order_by(DirectMessage.timestamp.desc()).first()
        
        if user:
            unread_count = db.query(DirectMessage).filter(
                DirectMessage.sender_id == uid,
                DirectMessage.receiver_id == current_user.id,
                DirectMessage.is_read == False
            ).count()
            chats.append({
                "user_id": user.id,
                "name": user.name,
                "role": user.role,
                "last_message": last_msg.content if last_msg else "",
                "timestamp": last_msg.timestamp if last_msg else None,
                "unread_count": unread_count
            })
            
    return sorted(chats, key=lambda x: x['timestamp'] or datetime.min, reverse=True)

@app.get("/messages/{other_user_id}")
def get_conversation(
    other_user_id: int,
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Mark incoming messages as read
    db.query(DirectMessage).filter(
        DirectMessage.sender_id == other_user_id,
        DirectMessage.receiver_id == current_user.id,
        DirectMessage.is_read == False
    ).update({"is_read": True})
    db.commit()

    msgs = db.query(DirectMessage).filter(
        ((DirectMessage.sender_id == current_user.id) & (DirectMessage.receiver_id == other_user_id)) |
        ((DirectMessage.sender_id == other_user_id) & (DirectMessage.receiver_id == current_user.id))
    ).order_by(DirectMessage.timestamp).all()
    return msgs

# --- PDF Report Download ---

@app.get("/reports/{report_id}/download")
def download_report(
    report_id: int,
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    report = db.query(Report).filter(Report.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="Report not found")
    
    # Allow if owner or doctor
    if report.patient_id != current_user.id and current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get patient name
    patient = db.query(User).filter(User.id == report.patient_id).first()
    patient_name = patient.name if patient else "Unknown"
    
    pdf_bytes = pdf_generator.generate(report, patient_name)
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=report_{report_id}.pdf"}
    )

@app.get("/prescriptions/{prescription_id}/download")
def download_prescription(
    prescription_id: int,
    current_user: User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    prescription = db.query(Prescription).filter(Prescription.id == prescription_id).first()
    if not prescription:
        raise HTTPException(status_code=404, detail="Prescription not found")
    
    # Allow if owner or doctor
    if prescription.patient_id != current_user.id and current_user.role != "doctor":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Get patient name
    patient = db.query(User).filter(User.id == prescription.patient_id).first()
    patient_name = patient.name if patient else "Unknown Patient"
    
    # Get doctor name if available
    doctor_name = "System"
    if hasattr(prescription, 'doctor_id') and prescription.doctor_id:
        doctor = db.query(User).filter(User.id == prescription.doctor_id).first()
        if doctor:
            doctor_name = doctor.name

    pdf_bytes = prescription_pdf_generator.generate(prescription, patient_name, doctor_name)
    
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename=prescription_{prescription_id}.pdf"}
    )

if __name__ == "__main__":
    import uvicorn
    print("\n" + "="*50)
    print("🚀 API Server is starting up!")
    print("📚 SWAGGER UI for backend is at: http://localhost:8000/docs")
    print("="*50 + "\n")
    uvicorn.run(app, host="0.0.0.0", port=8000)