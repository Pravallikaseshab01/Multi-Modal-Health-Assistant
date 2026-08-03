from database import engine
from models_db import Base, User, Report, Prescription, ChatMessage

print("Creating database tables...")
Base.metadata.create_all(bind=engine)
print("Database tables created successfully!")
