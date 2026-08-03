"""
External Model Loader — Handles breastcancer.h5, skin.h5, v2-cnn.h5

Model Details (from inspection):
  breastcancer.h5  — Keras, input (128,128,3), output (1,)  sigmoid binary
  skin.h5          — Keras, input (28,28,3),   output (7,)  softmax 7-class
  v2-cnn.h5        — Keras, input (64,64,3),   output (3,)  softmax 3-class
"""

import os
import numpy as np
from PIL import Image

# ── TensorFlow lazy import ──────────────────────────────
_tf = None

def _get_tf():
    global _tf
    if _tf is None:
        os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
        import tensorflow as tf
        _tf = tf
    return _tf


# ── Model specs per cancer type ─────────────────────────
MODEL_SPECS = {
    "Breast Cancer": {
        "input_size": (128, 128),
        "output_type": "sigmoid",   # single neuron, 0-1
        "num_classes": 1,
    },
    "Skin Cancer": {
        "input_size": (28, 28),
        "output_type": "softmax",   # 7 classes
        "num_classes": 7,
    },
    "Lung Cancer": {
        "input_size": (64, 64),
        "output_type": "softmax",   # 3 classes
        "num_classes": 3,
    },
}


class ExternalModelWrapper:
    """Load and run inference for a specific cancer detection model."""

    def __init__(self, model_path: str, cancer_type: str):
        self.model_path = model_path
        self.cancer_type = cancer_type
        self.spec = MODEL_SPECS.get(cancer_type, {})
        self.model = None
        self._load()

    # ── Loading ──────────────────────────────────────────
    def _load(self):
        if not os.path.exists(self.model_path):
            print(f"⚠  Model file not found: {self.model_path}")
            return

        print(f"Loading {self.cancer_type} model from {self.model_path} …")
        tf = _get_tf()
        try:
            self.model = tf.keras.models.load_model(
                self.model_path, compile=False
            )
            print(f"  ✓ Loaded  input={self.model.input_shape}  output={self.model.output_shape}")
        except Exception as e:
            print(f"  ✗ Load error: {e}")

    # ── Prediction ───────────────────────────────────────
    def predict(self, image_pil: Image.Image) -> float:
        """
        Return a cancer-positive probability in [0, 1].
        - Sigmoid binary → raw output
        - Softmax multi-class → 1 - P(normal/class-0) = cancer probability
        """
        if self.model is None:
            return 0.5  # model missing → uncertain

        try:
            size = self.spec["input_size"]
            img = image_pil.resize(size)
            arr = np.array(img, dtype=np.float32) / 255.0
            arr = np.expand_dims(arr, axis=0)  # (1, H, W, 3)

            prediction = self.model.predict(arr, verbose=0)

            if self.spec["output_type"] == "sigmoid":
                # Single neuron → value IS the positive probability
                return float(prediction[0][0])
            else:
                # Softmax multi-class:
                # Class 0 = normal/benign → cancer prob = 1 - P(class 0)
                # Also return the max non-zero class probability for detail
                probs = prediction[0]
                cancer_prob = 1.0 - float(probs[0])
                return cancer_prob

        except Exception as e:
            print(f"  ✗ Prediction error ({self.cancer_type}): {e}")
            import traceback; traceback.print_exc()
            return 0.5

    def predict_detailed(self, image_pil: Image.Image) -> dict:
        """
        Return detailed per-class probabilities for the frontend.
        """
        if self.model is None:
            return {"cancer_probability": 0.5, "class_probabilities": []}

        try:
            size = self.spec["input_size"]
            img = image_pil.resize(size)
            arr = np.array(img, dtype=np.float32) / 255.0
            arr = np.expand_dims(arr, axis=0)

            prediction = self.model.predict(arr, verbose=0)

            if self.spec["output_type"] == "sigmoid":
                prob = float(prediction[0][0])
                return {
                    "cancer_probability": prob,
                    "class_probabilities": [
                        {"class": "Benign", "probability": round(1 - prob, 4)},
                        {"class": "Malignant", "probability": round(prob, 4)},
                    ]
                }
            else:
                probs = prediction[0].tolist()
                cancer_prob = 1.0 - probs[0]
                class_probs = [
                    {"class": f"Class {i}", "probability": round(p, 4)}
                    for i, p in enumerate(probs)
                ]
                return {
                    "cancer_probability": round(cancer_prob, 4),
                    "class_probabilities": class_probs
                }
        except Exception as e:
            print(f"  ✗ Detailed prediction error ({self.cancer_type}): {e}")
            return {"cancer_probability": 0.5, "class_probabilities": []}
