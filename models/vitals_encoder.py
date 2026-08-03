
import torch
import torch.nn as nn
from configs.config import Config

class VitalsEncoder(nn.Module):
    def __init__(self):
        super(VitalsEncoder, self).__init__()
        self.net = nn.Sequential(
            nn.Linear(Config.VITALS_INPUT_DIM, Config.VITALS_HIDDEN_DIM),
            nn.ReLU(),
            nn.Linear(Config.VITALS_HIDDEN_DIM, Config.VITALS_OUTPUT_DIM),
            nn.ReLU()
        )

    def forward(self, x):
        # x shape: (batch_size, VITALS_INPUT_DIM)
        return self.net(x) # shape: (batch_size, VITALS_OUTPUT_DIM)

if __name__ == "__main__":
    # Test
    model = VitalsEncoder()
    dummy_input = torch.randn(1, Config.VITALS_INPUT_DIM)
    output = model(dummy_input)
    print(f"Vitals Encoder Output Shape: {output.shape}")
