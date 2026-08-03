
import torch
import torch.nn as nn
from torchvision import models
from configs.config import Config

class ImageEncoder(nn.Module):
    def __init__(self):
        super(ImageEncoder, self).__init__()
        # Use a pre-trained ResNet18
        self.backbone = models.resnet18(pretrained=True)
        
        # Replace the final fully connected layer to output the desired embedding dimension
        num_ftrs = self.backbone.fc.in_features
        self.backbone.fc = nn.Linear(num_ftrs, Config.IMAGE_EMBED_DIM)
        
        self.relu = nn.ReLU()

    def forward(self, x):
        # x shape: (batch_size, 3, 224, 224)
        x = self.backbone(x)
        x = self.relu(x)
        return x # shape: (batch_size, IMAGE_EMBED_DIM)

if __name__ == "__main__":
    # Test
    model = ImageEncoder()
    dummy_input = torch.randn(1, 3, Config.IMAGE_SIZE, Config.IMAGE_SIZE)
    output = model(dummy_input)
    print(f"Image Encoder Output Shape: {output.shape}")
