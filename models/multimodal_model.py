
import torch
import torch.nn as nn
from models.image_encoder import ImageEncoder
from models.text_encoder import TextEncoder
from models.vitals_encoder import VitalsEncoder
from fusion.attention_fusion import AttentionFusion
from configs.config import Config

class MultimodalCancerModel(nn.Module):
    def __init__(self):
        super(MultimodalCancerModel, self).__init__()
        
        # Instantiate sub-modules
        self.image_encoder = ImageEncoder()
        self.text_encoder = TextEncoder()
        self.vitals_encoder = VitalsEncoder()
        self.fusion_layer = AttentionFusion()
        
        # Helper to project single probability score to embedding dimension
        self.prob_projector = nn.Linear(1, Config.IMAGE_EMBED_DIM)
        
    def forward(self, images, texts, vitals, external_img_prob=None):
        # 1. Image Encoding (batch, 3, 224, 224) -> (batch, 512)
        if external_img_prob is not None:
            # If using an external expert model, we take its probability score
            # and project it to the same embedding space as the image encoder would have produced.
            # This allows the fusion layer to work seamlessly.
            # external_img_prob shape: (batch, 1)
            img_features = self.prob_projector(external_img_prob)
            img_features = torch.relu(img_features)
        else:
            img_features = self.image_encoder(images)
        
        # 2. Text Encoding (list of str) -> (batch, 768)
        txt_features = self.text_encoder(texts)
        
        # 3. Vitals Encoding (batch, 5) -> (batch, 32)
        vit_features = self.vitals_encoder(vitals)
        
        # 4. Fusion & Prediction
        logits, attn_weights = self.fusion_layer(img_features, txt_features, vit_features)
        
        return logits, attn_weights

if __name__ == "__main__":
    # Integration Test
    model = MultimodalCancerModel().to(Config.DEVICE)
    
    # Dummy Inputs
    dummy_img = torch.randn(2, 3, Config.IMAGE_SIZE, Config.IMAGE_SIZE).to(Config.DEVICE)
    dummy_txt = ["Patient has a tumor.", "No significant findings."]
    dummy_vit = torch.randn(2, Config.VITALS_INPUT_DIM).to(Config.DEVICE)
    
    logits, attn = model(dummy_img, dummy_txt, dummy_vit)
    print(f"Final Logits Shape: {logits.shape}")
    print(f"Attention Weights Shape: {attn.shape}")
