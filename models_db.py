from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON, Boolean
from sqlalchemy.orm import relationship
from database import Base
import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    role = Column(String) # "patient" or "doctor"
    name = Column(String)
    
    # Patient Profile
    age = Column(Integer, nullable=True)
    gender = Column(String, nullable=True)
    
    # Doctor Profile
    specialty = Column(String, nullable=True)
    fee = Column(Float, nullable=True)
    
    reports = relationship("Report", back_populates="patient")
    prescriptions = relationship("Prescription", foreign_keys="Prescription.patient_id", back_populates="patient")
    chat_history = relationship("ChatMessage", back_populates="patient")
    
    # New: Appointments
    patient_appointments = relationship("Appointment", foreign_keys="Appointment.patient_id", back_populates="patient")
    doctor_appointments = relationship("Appointment", foreign_keys="Appointment.doctor_id", back_populates="doctor")
    
    # Messaging
    sent_messages = relationship("DirectMessage", foreign_keys="DirectMessage.sender_id", back_populates="sender")
    received_messages = relationship("DirectMessage", foreign_keys="DirectMessage.receiver_id", back_populates="receiver")

class Report(Base):
    __tablename__ = "reports"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Diagnosis
    image_path = Column(String, nullable=True)
    clinical_text = Column(Text)
    vitals = Column(JSON) # Store as JSON: {"hr": 72, "bp": "120/80"}
    
    prediction = Column(String)
    risk_score = Column(Float)
    explanation = Column(JSON) # List of strings
    recommendations = Column(JSON) # List of strings (NEW)
    
    patient = relationship("User", back_populates="reports")

class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id"))
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=True) # Optional if AI generated or system assigned
    
    date_issued = Column(DateTime, default=datetime.datetime.utcnow)
    medications = Column(JSON) # List of {"name": "X", "dosage": "Y"}
    notes = Column(Text)
    
    patient = relationship("User", back_populates="prescriptions", foreign_keys=[patient_id])

class ChatMessage(Base):
    __tablename__ = "chat_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id"))
    content = Column(Text)
    sender = Column(String) # "user" or "bot"
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    patient = relationship("User", back_populates="chat_history")

class Appointment(Base):
    __tablename__ = "appointments"
    
    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("users.id"))
    doctor_id = Column(Integer, ForeignKey("users.id"))
    
    date = Column(String)
    time = Column(String)
    status = Column(String, default="Confirmed")
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    patient = relationship("User", foreign_keys=[patient_id], back_populates="patient_appointments")
    doctor = relationship("User", foreign_keys=[doctor_id], back_populates="doctor_appointments")

class DirectMessage(Base):
    __tablename__ = "direct_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"))
    receiver_id = Column(Integer, ForeignKey("users.id"))
    content = Column(Text)
    is_read = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    sender = relationship("User", foreign_keys=[sender_id], back_populates="sent_messages")
    receiver = relationship("User", foreign_keys=[receiver_id], back_populates="received_messages")
