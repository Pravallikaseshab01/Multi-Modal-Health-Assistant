
# NSSC — Multimodal Cancer Diagnosis System

A production-ready multimodal cancer diagnosis platform using **Neuro-Symbolic AI** principles with a **React** frontend and **FastAPI** backend.

## Key Features

- **3 Specialist Cancer Models** — Pre-trained deep learning models for Breast, Skin, and Lung cancer detection
- **Multimodal Fusion** — Combines Medical Images (CNN), Clinical Text (BERT), and Patient Vitals (MLP) using attention-based fusion
- **Neuro-Symbolic Reasoning** — Rule-based refinement engine that applies medical heuristics to improve predictions
- **Role-based Access** — Separate dashboards for Patients (upload & analysis) and Doctors (prescriptions & patient management)
- **AI Chatbot** — Gemini-powered health assistant
- **PDF Reports** — Downloadable analysis reports

## Integrated Models

| Model | File | Input Size | Architecture | Classes |
|-------|------|-----------|-------------|---------|
| **Breast Cancer** | `breastcancer.h5` | 128×128 | CNN (Keras) | Binary (Sigmoid) |
| **Skin Cancer** | `skin.h5` | 28×28 | CNN (Keras) | 7-class (Softmax) |
| **Lung Cancer** | `v2-cnn.h5` | 64×64 | CNN (Keras) | 3-class (Softmax) |

## Project Structure

```
├── api.py                  # FastAPI Backend (main entry point)
├── auth.py                 # JWT Authentication
├── database.py             # SQLAlchemy DB setup
├── models_db.py            # Database models (User, Report, Prescription)
├── init_db.py              # Database initialization
├── configs/
│   └── config.py           # Configuration & model paths
├── models/
│   ├── multimodal_model.py # Multimodal fusion model
│   ├── image_encoder.py    # CNN image encoder
│   ├── text_encoder.py     # BERT text encoder
│   ├── vitals_encoder.py   # MLP vitals encoder
│   ├── breastcancer.h5     # Breast cancer detection model
│   ├── skin.h5             # Skin cancer detection model
│   └── v2-cnn.h5           # Lung cancer detection model
├── fusion/
│   └── attention_fusion.py # Cross-modal attention fusion
├── symbolic/
│   └── rule_engine.py      # Neuro-symbolic rule engine
├── utils/
│   └── model_loader.py     # External model loader
├── services/
│   ├── chatbot.py          # Gemini AI chatbot
│   └── pdf_generator.py    # PDF report generator
├── frontend/               # React + Vite frontend
│   └── src/
│       └── pages/
│           ├── PatientDashboard.jsx
│           ├── DoctorDashboard.jsx
│           └── Login.jsx
├── test/                   # Test images
└── requirements.txt
```

## Setup & Run

### Prerequisites

- Python 3.10+
- Node.js 18+

### 1. Backend

```bash
# Create virtual environment & install dependencies
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

# Start API server
python api.py
```
API runs at **http://localhost:8000**

### 2. Frontend

```bash
cd frontend
npm install       # first time only
npm run dev
```

UI runs at **http://localhost:5173**

## Usage

1. Open **http://localhost:5173** in your browser
2. **Register** or **Login** (Patient or Doctor role)
3. **Patient Dashboard**:
   - Upload a medical image (X-ray/CT/Histopathology)
   - Select a **Cancer Detection Model** (Breast / Skin / Lung / General)
   - Add clinical notes
   - Click **Analyze Report**
   - View: Image Confidence, Multimodal Confidence, Attention Weights, Recommendations
4. **Doctor Dashboard**:
   - View patients and their risk scores
   - Issue prescriptions

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/auth/register` | POST | Register new user |
| `/auth/login` | POST | Login (returns JWT) |
| `/auth/google` | POST | Google SSO login |
| `/predict` | POST | Run cancer analysis (image + text + vitals + cancer_type) |
| `/history` | GET | Patient report history |
| `/prescriptions` | GET | Patient prescriptions |
| `/doctor/patients` | GET | List all patients (doctor only) |
| `/doctor/prescribe` | POST | Issue prescription (doctor only) |
| `/chat` | POST | AI chatbot |
| `/reports/{id}/download` | GET | Download PDF report |

## Environment Variables

Create a `.env` file in the project root:

```env
SECRET_KEY=your-secret-key
GEMINI_API_KEY=your-gemini-api-key
GOOGLE_CLIENT_ID=your-google-client-id       # optional
GOOGLE_CLIENT_SECRET=your-google-secret       # optional
```
