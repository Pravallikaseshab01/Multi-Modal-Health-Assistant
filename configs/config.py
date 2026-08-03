
import torch
import os
from dotenv import load_dotenv

# Load .env file
load_dotenv()

class Config:
    # General
    DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
    SEED = 42

    # --- Auth Config ---
    GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
    GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
    SECRET_KEY = os.getenv("SECRET_KEY", "supersecretkey")
    GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

    # Image Encoder
    IMAGE_SIZE = 224
    IMAGE_EMBED_DIM = 512
    IMAGE_MODEL_NAME = "resnet18" # simple backbone for prototype

    # Text Encoder
    TEXT_MODEL_NAME = "distilbert-base-uncased"
    TEXT_EMBED_DIM = 768
    MAX_TEXT_LEN = 128

    # Vitals Encoder
    VITALS_INPUT_DIM = 5 # age, gender (0/1), hr, bp_sys, bp_dia
    VITALS_HIDDEN_DIM = 64
    VITALS_OUTPUT_DIM = 32

    # Fusion
    FUSION_OUTPUT_DIM = 128
    NUM_CLASSES = 2 # Cancer / No Cancer (or Risk Level)

    # External Models
    MODEL_PATHS = {
        "Breast Cancer": "models/breastcancer.h5",
        "Skin Cancer": "models/skin.h5",
        "Lung Cancer": "models/v2-cnn.h5"
    }

    # Training (Dummy for prototype)
    BATCH_SIZE = 32
    LEARNING_RATE = 1e-4
