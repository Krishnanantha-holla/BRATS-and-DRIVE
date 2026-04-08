import io
import base64
import tempfile
from typing import Tuple

import numpy as np
import nibabel as nib
import torch
from PIL import Image
from monai.networks.nets import UNet


class BraTSSegmentationModel:
    """Loads and runs inference on BraTS UNet model."""

    def __init__(self, model_path: str, device: str = "cpu"):
        """Initialize model from checkpoint."""
        self.device = torch.device(device)
        self.model = self._load_model(model_path)
        self.model.eval()

    def _load_model(self, model_path: str) -> torch.nn.Module:
        """Load UNet model from .pth checkpoint."""
        # BraTS UNet: 4 input channels (FLAIR, T1, T1ce, T2), 4 output classes (bg + 3 tumor types)
        model = UNet(
            spatial_dims=3,
            in_channels=4,
            out_channels=4,
            channels=(16, 32, 64, 128, 256),
            strides=(2, 2, 2, 2),
            num_res_units=2,
        ).to(self.device)

        checkpoint = torch.load(model_path, map_location=self.device)
        
        # Handle both direct state_dict and wrapped checkpoint
        if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:
            model.load_state_dict(checkpoint["model_state_dict"])
        elif isinstance(checkpoint, dict) and "state_dict" in checkpoint:
            model.load_state_dict(checkpoint["state_dict"])
        else:
            model.load_state_dict(checkpoint)

        return model

    def load_nifti(self, file_bytes: bytes) -> np.ndarray:
        """Load NIfTI file from bytes and return as numpy array."""
        with tempfile.NamedTemporaryFile(suffix=".nii.gz", delete=True) as tmp:
            tmp.write(file_bytes)
            tmp.flush()
            nifti_img = nib.load(tmp.name)
            array = np.asarray(nifti_img.dataobj, dtype=np.float32)

        if array.ndim != 3:
            raise ValueError(f"Expected 3D NIfTI volume, got shape {array.shape}")

        return array

    def preprocess(self, volumes: dict[str, np.ndarray]) -> torch.Tensor:
        """
        Stack 4 modalities and preprocess to model input.
        volumes: dict with keys flair, t1, t1ce, t2
        Returns: (1, 4, D, H, W) tensor on device
        """
        # Stack modalities in order
        modalities = [volumes["flair"], volumes["t1"], volumes["t1ce"], volumes["t2"]]
        stacked = np.stack(modalities, axis=0)  # (4, D, H, W)

        # Normalize per channel
        for i in range(4):
            mean = stacked[i].mean()
            std = stacked[i].std()
            if std > 0:
                stacked[i] = (stacked[i] - mean) / std

        # Add batch dimension
        tensor = torch.from_numpy(stacked[np.newaxis, ...]).float().to(self.device)
        return tensor

    def infer(self, tensor: torch.Tensor) -> np.ndarray:
        """
        Run inference on preprocessed tensor.
        Returns: (D, H, W, 4) segmentation map with class probabilities
        """
        with torch.no_grad():
            logits = self.model(tensor)  # (1, 4, D, H, W)

        # Convert to probabilities
        probs = torch.softmax(logits, dim=1)  # (1, 4, D, H, W)
        return probs[0].permute(1, 2, 3, 0).cpu().numpy()  # (D, H, W, 4)

    def extract_slice(
        self, probabilities: np.ndarray, flair_volume: np.ndarray, z_index: int
    ) -> Tuple[np.ndarray, np.ndarray, np.ndarray]:
        """
        Extract and visualize axial slice at z_index.
        Returns: (mri_slice, prediction_slice, confidence_map)
        """
        slice_2d = probabilities[z_index]  # (H, W, 4)

        # MRI intensity (use FLAIR modality as the patient slice visualization).
        mri_slice = flair_volume[z_index]
        mri_slice = (mri_slice - mri_slice.min()) / (mri_slice.max() - mri_slice.min() + 1e-6)

        # Prediction: argmax of 4 classes
        prediction = np.argmax(slice_2d, axis=-1)

        # Confidence: max probability
        confidence = np.max(slice_2d, axis=-1)

        return mri_slice, prediction, confidence

    def render_to_png(
        self, data: np.ndarray, colormap: bool = False, cmap_name: str = "viridis"
    ) -> str:
        """Convert 2D numpy array to base64-encoded PNG."""
        # Normalize to 0-255
        data_norm = ((data - data.min()) / (data.max() - data.min() + 1e-6) * 255).astype(
            np.uint8
        )

        if colormap:
            img = Image.fromarray(data_norm, mode="L").convert("RGB")
        else:
            img = Image.fromarray(data_norm, mode="L")

        img_bytes = io.BytesIO()
        img.save(img_bytes, format="PNG")
        img_bytes.seek(0)

        b64 = base64.b64encode(img_bytes.getvalue()).decode("utf-8")
        return f"data:image/png;base64,{b64}"

    def segment(
        self,
        volumes: dict[str, bytes],
        z_index: int = 77,
    ) -> dict[str, str]:
        """
        End-to-end segmentation pipeline.
        Returns dict with base64-encoded PNG for original, depthmap, and prediction.
        """
        # Load NIfTI files
        loaded_vols = {mod: self.load_nifti(data) for mod, data in volumes.items()}

        # Ensure all modalities have identical shape.
        shapes = {mod: vol.shape for mod, vol in loaded_vols.items()}
        unique_shapes = set(shapes.values())
        if len(unique_shapes) != 1:
            raise ValueError(f"All modality volumes must share shape. Got: {shapes}")

        # Preprocess and infer
        tensor = self.preprocess(loaded_vols)
        segmentation = self.infer(tensor)

        depth = segmentation.shape[0]
        safe_z = max(0, min(z_index, depth - 1))

        # Extract z slice
        mri_slice, pred_slice, conf_slice = self.extract_slice(
            segmentation,
            loaded_vols["flair"],
            safe_z,
        )

        return {
            "original": self.render_to_png(mri_slice),
            "depthMap": self.render_to_png(conf_slice, colormap=True),
            "prediction": self.render_to_png(pred_slice, colormap=True),
        }
