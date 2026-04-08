# NeuroSeg AI Backend

FastAPI-based inference server for clinical-grade 3D U-Net brain tumor segmentation.

## Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## Run

```bash
python main.py
```

Server starts on `http://localhost:8000`

API docs: `http://localhost:8000/docs`

## API Endpoints

### POST /segment
Segment a single 4-modality MRI scan.

**Request:**
- flair (file): FLAIR modality NIfTI
- t1 (file): T1 modality NIfTI
- t1ce (file): T1ce modality NIfTI  
- t2 (file): T2 modality NIfTI
- z_depth (int, optional): Axial slice index (0-155, default 77)

**Response:**
```json
{
  "original": "data:image/png;base64,...",
  "depthMap": "data:image/png;base64,...",
  "prediction": "data:image/png;base64,..."
}
```

### GET /health
Health check endpoint.

## Model

Expects `../brats_unet_CLINICAL_100_epochs.pth` in parent directory (automatically loaded on startup).

Model: UNet with 4 input channels (4 MRI modalities) and 4 output classes (background + 3 tumor types).

## CORS

Configured for `http://localhost:3000` (Next.js frontend).
