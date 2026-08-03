
import torch
import torch.nn as nn
import torch.nn.functional as F
from configs.config import Config

class AttentionFusion(nn.Module):
    def __init__(self):
        super(AttentionFusion, self).__init__()
        
        # Define dimensions of input modalities
        self.img_dim = Config.IMAGE_EMBED_DIM
        self.txt_dim = Config.TEXT_EMBED_DIM
        self.vit_dim = Config.VITALS_OUTPUT_DIM
        
        # Project all modalities to a common dimension for attention
        self.common_dim = 128
        
        self.project_img = nn.Linear(self.img_dim, self.common_dim)
        self.project_txt = nn.Linear(self.txt_dim, self.common_dim)
        self.project_vit = nn.Linear(self.vit_dim, self.common_dim)
        
        # Attention Mechanism
        # Query is a learnable vector, Keys/Values are the projected modalities
        self.query = nn.Parameter(torch.randn(1, self.common_dim))
        
        # Output classification layer
        self.fc_out = nn.Linear(self.common_dim, Config.NUM_CLASSES)
        
    def forward(self, img_embed, txt_embed, vit_embed):
        # Project modalities
        # shapes: (batch_size, common_dim)
        p_img = self.project_img(img_embed)
        p_txt = self.project_txt(txt_embed)
        p_vit = self.project_vit(vit_embed)
        
        # Stack them: (batch_size, 3, common_dim)
        stacked = torch.stack([p_img, p_txt, p_vit], dim=1)
        
        # Compute Attention Scores
        # Query shape: (1, common_dim) -> (batch_size, 1, common_dim)
        query = self.query.expand(stacked.size(0), -1, -1)
        
        # (batch_size, 1, common_dim) * (batch_size, common_dim, 3) -> (batch_size, 1, 3)
        attn_scores = torch.bmm(query, stacked.transpose(1, 2))
        attn_weights = F.softmax(attn_scores, dim=2)
        
        # Weighted Sum
        # (batch_size, 1, 3) * (batch_size, 3, common_dim) -> (batch_size, 1, common_dim)
        fused = torch.bmm(attn_weights, stacked)
        fused = fused.squeeze(1) # (batch_size, common_dim)
        
        return fused, attn_weights

if __name__ == "__main__":
    model = AttentionFusion()
    dummy_img = torch.randn(2, Config.IMAGE_EMBED_DIM)
    dummy_txt = torch.randn(2, Config.TEXT_EMBED_DIM)
    dummy_vit = torch.randn(2, Config.VITALS_OUTPUT_DIM)
    
    fused, weights = model(dummy_img, dummy_txt, dummy_vit)
    print(f"Fused Output Shape: {fused.shape}")
    print(f"Attention Weights: {weights}")
