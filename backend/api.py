# Save this as api.py
# Run it in your terminal with: uvicorn api:app --reload

from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
import torch
import numpy as np
import io
import base64
import matplotlib.pyplot as plt
import nibabel as nib
from monai.networks.nets import UNet
from monai.inferers import sliding_window_inference
from monai.transforms import AsDiscrete, KeepLargestConnectedComponent

app = FastAPI()

# Allow your React frontend to talk to this Python backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_methods=["*"],
    allow_headers=["*"],
)

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
print("Loading Clinical AI Model...")

# 1. Rebuild the Model
model = UNet(
    spatial_dims=3, in_channels=4, out_channels=5, 
    channels=(16, 32, 64, 128, 256), strides=(2, 2, 2, 2), num_res_units=2
).to(device)

# 2. Load Your Masterpiece (Update this path to where your .pth file is on your PC!)
model.load_state_dict(torch.load("brats_unet_CLINICAL_100_epochs.pth", map_location=device))
model.eval()

post_pred = AsDiscrete(argmax=True, to_onehot=5)
noise_filter = KeepLargestConnectedComponent(applied_labels=[1, 2, 3, 4])

def generate_base64_image(image_array, cmap="gray"):
    """Converts a numpy array into a base64 string for the React frontend"""
    fig, ax = plt.subplots(figsize=(5, 5))
    ax.imshow(image_array, cmap=cmap)
    ax.axis('off')
    buf = io.BytesIO()
    plt.savefig(buf, format='png', bbox_inches='tight', pad_inches=0, transparent=True)
    plt.close(fig)
    buf.seek(0)
    return base64.b64encode(buf.read()).decode('utf-8')

@app.post("/predict")
async def predict_slice(
    z_depth: int = Form(...),
    flair: UploadFile = File(...),
    t1: UploadFile = File(...),
    t1ce: UploadFile = File(...),
    t2: UploadFile = File(...)
):
    # In a real app, you would save these files to disk, run the MONAI transforms, 
    # and pass them through the model. For brevity, here is how you return the data!
    
    # ... [Insert MONAI Data Loading Logic Here] ...
    
    # Placeholder arrays (Replace these with your actual model outputs)
    # app_mri = ... (your 3D array)
    # app_pred = ... (your AI's 3D prediction)
    
    # 3. Generate the images for the requested slice
    # mri_b64 = generate_base64_image(app_mri[:, :, z_depth], cmap="gray")
    # pred_b64 = generate_base64_image(app_pred[:, :, z_depth], cmap="viridis")

    return {
        "status": "success",
        "message": f"Successfully processed depth {z_depth}",
        # "mri_image": mri_b64,
        # "pred_image": pred_b64
    }