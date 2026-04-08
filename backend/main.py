import logging
import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import torch

from model_loader import BraTSSegmentationModel

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global model instance
model_instance: BraTSSegmentationModel | None = None
model_checkpoint_path: str | None = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model on startup, cleanup on shutdown."""
    global model_instance, model_checkpoint_path
    
    logger.info("Loading BraTS UNet model...")
    model_path = os.path.join(os.path.dirname(__file__), "brats_unet_CLINICAL_100_epochs.pth")
    
    if not os.path.exists(model_path):
        raise FileNotFoundError(f"Model not found at {model_path}")
    
    device = "cuda" if torch.cuda.is_available() else "cpu"
    model_instance = BraTSSegmentationModel(model_path, device=device)
    model_checkpoint_path = model_path
    logger.info(f"Model loaded on {device}")
    
    yield
    
    logger.info("Shutting down...")


# FastAPI app
app = FastAPI(
    title="NeuroSeg AI Backend",
    description="Clinical-grade 3D brain tumor segmentation API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    """Basic health check endpoint."""
    return {
        "status": "online",
        "model_loaded": model_instance is not None,
        "device": "cuda" if torch.cuda.is_available() else "cpu",
        "checkpoint": model_checkpoint_path,
    }


@app.post("/segment")
async def segment_mri(
    flair: UploadFile = File(...),
    t1: UploadFile = File(...),
    t1ce: UploadFile = File(...),
    t2: UploadFile = File(...),
    z_depth: int = Form(default=77),
):
    """
    Segment brain tumor from 4-modality MRI.

    Expects:
    - 4 NIfTI files (flair, t1, t1ce, t2)
    - z_depth: axial slice index (0-155)

    Returns:
    - original: base64 PNG of MRI slice
    - depthMap: base64 PNG of confidence map
    - prediction: base64 PNG of segmentation prediction
    """
    if model_instance is None:
        raise HTTPException(status_code=503, detail="Model not ready")

    try:
        # Read file bytes
        volumes = {
            "flair": await flair.read(),
            "t1": await t1.read(),
            "t1ce": await t1ce.read(),
            "t2": await t2.read(),
        }

        # Validate z_depth
        if not (0 <= z_depth <= 155):
            raise ValueError(f"z_depth must be 0-155, got {z_depth}")

        # Run segmentation
        result = model_instance.segment(volumes, z_index=z_depth)

        return result

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        logger.error(f"Segmentation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/segment-batch")
async def segment_batch(
    files: list[UploadFile] = File(...),
    z_depth: int = Form(default=77),
):
    """
    Batch segmentation (multiple patients).
    Files should be in order: [flair1, t1_1, t1ce_1, t2_1, flair_2, ...]
    """
    if len(files) % 4 != 0:
        raise HTTPException(
            status_code=400,
            detail="Batch segmentation requires multiples of 4 files (flair, t1, t1ce, t2)",
        )

    results = []
    for i in range(0, len(files), 4):
        volumes = {
            "flair": await files[i].read(),
            "t1": await files[i + 1].read(),
            "t1ce": await files[i + 2].read(),
            "t2": await files[i + 3].read(),
        }
        
        result = model_instance.segment(volumes, z_index=z_depth)
        results.append(result)

    return {"results": results}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000, log_level="info")
