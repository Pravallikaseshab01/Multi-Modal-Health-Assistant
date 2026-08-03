
import torch
import torch.nn as nn
from transformers import AutoModel, AutoTokenizer
from configs.config import Config

class TextEncoder(nn.Module):
    def __init__(self):
        super(TextEncoder, self).__init__()
        self.tokenizer = AutoTokenizer.from_pretrained(Config.TEXT_MODEL_NAME)
        self.bert = AutoModel.from_pretrained(Config.TEXT_MODEL_NAME)
        
        # Freeze the BERT model for faster prototype execution (optional)
        # for param in self.bert.parameters():
        #     param.requires_grad = False
            
        self.projection = nn.Linear(Config.TEXT_EMBED_DIM, Config.TEXT_EMBED_DIM)
        self.relu = nn.ReLU()

    def forward(self, text_list):
        # Tokenize
        inputs = self.tokenizer(
            text_list, 
            padding=True, 
            truncation=True, 
            max_length=Config.MAX_TEXT_LEN, 
            return_tensors="pt"
        ).to(Config.DEVICE)
        
        # Forward pass through BERT
        outputs = self.bert(**inputs)
        
        # Use the [CLS] token embedding (first token)
        cls_embedding = outputs.last_hidden_state[:, 0, :]
        
        x = self.projection(cls_embedding)
        x = self.relu(x)
        return x # shape: (batch_size, TEXT_EMBED_DIM)

if __name__ == "__main__":
    # Test
    model = TextEncoder().to(Config.DEVICE)
    dummy_text = ["Patient shows signs of fatigue.", "Normal verify."]
    output = model(dummy_text)
    print(f"Text Encoder Output Shape: {output.shape}")
