
import os
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'  # Suppress TF logging
from utils.model_loader import ExternalModelWrapper
from PIL import Image
import sys

def verify_models():
    print("\n🔬 Verifying Cancer Detection Models...\n")
    
    # Define test images
    test_images = {
        "Lung Cancer Test": "test/lung-cancer.jpg",
        "General Test": "test/images.jpeg"
    }
    
    # 1. Check Files
    print("📂 Checking Model Files:")
    models = {
        "Breast Cancer": "models/breastcancer.h5",
        "Skin Cancer": "models/skin.h5",
        "Lung Cancer": "models/v2-cnn.h5"
    }
    
    for name, path in models.items():
        exists = "✅ Found" if os.path.exists(path) else "❌ MISSING"
        print(f"  - {name}: {path} ... {exists}")

    print("\n🧠 Running Inference Tests:")
    
    for img_name, img_path in test_images.items():
        if not os.path.exists(img_path):
            print(f"  ⚠️ Skipping {img_name} (File not found: {img_path})")
            continue
            
        print(f"\n  📸 Testing Image: {img_name} ({img_path})")
        try:
            pil_img = Image.open(img_path).convert('RGB')
        except Exception as e:
            print(f"    ❌ Error opening image: {e}")
            continue

        for model_name, model_path in models.items():
            if not os.path.exists(model_path):
                continue
                
            print(f"    🔹 Model: {model_name}")
            try:
                # Load model
                wrapper = ExternalModelWrapper(model_path, model_name)
                
                # Predict
                prob = wrapper.predict(pil_img)
                detailed = wrapper.predict_detailed(pil_img)
                
                # Display Results
                print(f"       ► Confidence: {prob*100:.2f}%")
                if "class_probabilities" in detailed and detailed["class_probabilities"]:
                    print("       ► Class Breakdown:")
                    for cp in detailed["class_probabilities"]:
                        print(f"         • {cp['class']}: {cp['probability']*100:.2f}%")
                        
            except Exception as e:
                print(f"       ❌ Inference Failed: {e}")

    print("\n✅ Verification Complete.")

if __name__ == "__main__":
    verify_models()
