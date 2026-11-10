import base64
import binascii
import io
import math
import os
import re
import threading
import warnings
from contextlib import asynccontextmanager

import torch
from fastapi import FastAPI, HTTPException
from PIL import Image, ImageFile, ImageOps, UnidentifiedImageError
from pydantic import BaseModel
from transformers import SamModel, SamProcessor


MODEL_ID = "flaviagiammarino/medsam-vit-base"
MAX_IMAGE_BYTES = 18 * 1024 * 1024
MAX_IMAGE_PIXELS = 16_000_000
MODEL_LOCK = threading.Lock()
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
ImageFile.LOAD_TRUNCATED_IMAGES = False
warnings.simplefilter("error", Image.DecompressionBombWarning)

model = None
processor = None
device = None


class SegmentationRequest(BaseModel):
    imageData: str
    promptBox: list[float]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global device, model, processor

    requested_device = os.environ.get("MEDSAM_DEVICE", "auto")
    if requested_device == "auto":
        device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    else:
        device = torch.device(requested_device)
        if device.type == "cuda" and not torch.cuda.is_available():
            raise RuntimeError("MEDSAM_DEVICE requests CUDA, but CUDA is not available.")

    print(f"Loading {MODEL_ID} on {device}; the initial download is approximately 1.7 GB.")
    processor = SamProcessor.from_pretrained(MODEL_ID)
    model = SamModel.from_pretrained(MODEL_ID).to(device)
    model.eval()
    print("MedSAM is ready for prompt-based segmentation only.")
    yield
    model = None
    processor = None


app = FastAPI(
    title="Local MedSAM segmentation service",
    description="Prompt-based image segmentation only. It does not classify or diagnose.",
    lifespan=lifespan,
)


@app.get("/health")
def health():
    return {
        "status": "online" if model is not None else "loading",
        "model": MODEL_ID,
        "task": "prompt-based segmentation only",
        "device": str(device) if device else None,
    }


@app.post("/segment")
def segment(request: SegmentationRequest):
    if model is None or processor is None or device is None:
        raise HTTPException(status_code=503, detail="MedSAM model is still loading.")

    image_match = re.fullmatch(
        r"data:(image/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})",
        request.imageData,
    )
    if not image_match:
        raise HTTPException(status_code=400, detail="Provide a JPEG, PNG, or WebP data URL.")

    try:
        image_bytes = base64.b64decode(image_match.group(2), validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=400, detail="The image data is not valid base64.")
    if not image_bytes or len(image_bytes) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=400, detail="The image must be smaller than 18 MB.")

    try:
        with Image.open(io.BytesIO(image_bytes)) as source_image:
            if source_image.format not in {"JPEG", "PNG", "WEBP"}:
                raise HTTPException(status_code=400, detail="Use a JPEG, PNG, or WebP image.")
            if source_image.width * source_image.height > MAX_IMAGE_PIXELS:
                raise HTTPException(status_code=400, detail="The image exceeds the 16-megapixel limit.")
            oriented_image = ImageOps.exif_transpose(source_image)
            image = oriented_image.convert("RGB")
            image.load()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, Image.DecompressionBombWarning):
        raise HTTPException(status_code=400, detail="The image is invalid or exceeds the pixel limit.")

    width, height = image.size
    if width * height > MAX_IMAGE_PIXELS:
        raise HTTPException(status_code=400, detail="The image exceeds the 16-megapixel limit.")

    box = request.promptBox
    if len(box) != 4 or not all(math.isfinite(value) for value in box):
        raise HTTPException(status_code=400, detail="The region box must contain four finite coordinates.")
    x0, y0, x1, y1 = box
    if x0 < 0 or y0 < 0 or x1 > width or y1 > height or x1 <= x0 or y1 <= y0:
        raise HTTPException(status_code=400, detail="The region box must lie within the uploaded image.")

    try:
        with MODEL_LOCK, torch.inference_mode():
            inputs = processor(image, input_boxes=[[box]], return_tensors="pt")
            inputs = {
                name: value.to(device) if hasattr(value, "to") else value
                for name, value in inputs.items()
            }
            outputs = model(**inputs, multimask_output=False)
            probabilities = processor.image_processor.post_process_masks(
                outputs.pred_masks.sigmoid().cpu(),
                inputs["original_sizes"].cpu(),
                inputs["reshaped_input_sizes"].cpu(),
                binarize=False,
            )
            mask_bytes = (
                (probabilities[0][0] > 0.5)
                .to(torch.uint8)
                .mul_(112)
                .cpu()
                .numpy()
                .tobytes()
            )
    except (RuntimeError, ValueError, IndexError, KeyError, TypeError, AttributeError) as error:
        print(f"MedSAM inference failed: {error}")
        raise HTTPException(status_code=502, detail="MedSAM could not produce a segmentation mask.")

    overlay = Image.new("RGBA", (width, height), (56, 189, 248, 0))
    overlay.putalpha(Image.frombytes("L", (width, height), mask_bytes))
    output = io.BytesIO()
    overlay.save(output, format="PNG", optimize=True)
    return {
        "success": True,
        "maskPng": base64.b64encode(output.getvalue()).decode("ascii"),
        "width": width,
        "height": height,
        "assessmentStatus": "segmentation-only",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host="127.0.0.1",
        port=int(os.environ.get("MEDSAM_PORT", "8000")),
    )
