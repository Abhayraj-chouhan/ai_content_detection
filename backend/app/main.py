"""FastAPI application – AI Content Detection API (v2 – enhanced analytics)."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from app import config
from app.services import image_detector, text_detector

logging.basicConfig(level=logging.INFO, format="%(asctime)s  %(levelname)-8s  %(name)s  %(message)s")
logger = logging.getLogger(__name__)

_image_status: dict = {}
_text_status: dict = {}


@asynccontextmanager
async def lifespan(app: FastAPI):
    global _image_status, _text_status
    logger.info("Loading models …")
    _image_status = image_detector.load_model()
    _text_status = text_detector.load_model()
    logger.info("Image model status: %s", _image_status)
    logger.info("Text  model status: %s", _text_status)
    yield


app = FastAPI(
    title="Sentinel AI – Content Detection API",
    version="2.0.0",
    description="Detect AI-generated images and text with deep forensic analysis.",
    lifespan=lifespan,
)

# CORS: allow chrome-extension:// origins (they don't match wildcard patterns
# in Starlette's CORSMiddleware, so we use allow_origin_regex alongside the list)
app.add_middleware(
    CORSMiddleware,
    allow_origins=config.CORS_ORIGINS,
    allow_origin_regex=r"^chrome-extension://.*$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class TextRequest(BaseModel):
    text: str = Field(..., min_length=20, description="Text to analyse (≥ 20 characters)")


class HealthResponse(BaseModel):
    status: str
    image_model_loaded: bool
    image_input_shape: Optional[list] = None
    image_error: Optional[str] = None
    text_model_loaded: bool
    text_input_shape: Optional[list] = None
    text_error: Optional[str] = None


@app.get("/health", response_model=HealthResponse)
async def health():
    return HealthResponse(
        status="ok",
        image_model_loaded=image_detector.is_loaded(),
        image_input_shape=image_detector.get_input_shape(),
        image_error=_image_status.get("error"),
        text_model_loaded=text_detector.is_loaded(),
        text_input_shape=text_detector.get_input_shape(),
        text_error=_text_status.get("error"),
    )


ALLOWED_IMAGE_TYPES = {"image/png", "image/jpeg", "image/webp"}
ALLOWED_VIDEO_TYPES = {
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-msvideo",
    "video/mpeg",
    "application/octet-stream",  # some browsers send this for mp4
}


@app.post("/api/detect/frames")
async def detect_frames(files: list[UploadFile] = File(...)):
    """
    Direct batch frame verification for browser extensions and canvas captures.
    """
    if not image_detector.is_loaded():
        raise HTTPException(503, "Deepfake detection model not loaded. Check /health.")
    if not files:
        raise HTTPException(400, "No frames provided.")

    frame_bytes_list = []
    for f in files[:20]:
        raw = await f.read()
        if raw and len(raw) > 50:
            frame_bytes_list.append(raw)

    if not frame_bytes_list:
        raise HTTPException(400, "All submitted frames were empty.")

    result = await image_detector.detect_frame_batch(frame_bytes_list)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@app.post("/api/detect/video")
async def detect_video(file: UploadFile = File(...)):
    filename = (file.filename or "").lower()
    is_video_ext = any(filename.endswith(ext) for ext in [".mp4", ".webm", ".mov", ".avi", ".mkv"])
    if file.content_type not in ALLOWED_VIDEO_TYPES and not is_video_ext:
        raise HTTPException(400, f"Unsupported video type: {file.content_type or 'unknown'}")
    if not image_detector.is_loaded():
        raise HTTPException(503, "Deepfake detection model not loaded. Check /health.")
    raw = await file.read()
    if len(raw) > 100 * 1024 * 1024:
        raise HTTPException(413, "Video file too large (max 100 MB).")
    result = await image_detector.detect_video(raw)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@app.post("/api/detect/image")
async def detect_image(file: UploadFile = File(...)):
    if file.content_type not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(400, f"Unsupported image type: {file.content_type}")
    if not image_detector.is_loaded():
        raise HTTPException(503, "Image model not loaded. Check /health.")
    raw = await file.read()
    if len(raw) > 20 * 1024 * 1024:
        raise HTTPException(413, "Image too large (max 20 MB).")
    result = await image_detector.detect(raw)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@app.post("/api/detect/text")
async def detect_text(body: TextRequest):
    if not text_detector.is_loaded():
        raise HTTPException(503, "Text model not loaded. Check /health.")
    result = await text_detector.detect(body.text)
    if "error" in result:
        raise HTTPException(500, result["error"])
    return result


@app.post("/api/detect/combined")
async def detect_combined(
    text: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
):
    results: dict = {}
    if text and len(text) >= 20:
        if text_detector.is_loaded():
            results["text"] = await text_detector.detect(text)
        else:
            results["text"] = {"error": "Text model not loaded."}
    if file and file.content_type in ALLOWED_IMAGE_TYPES:
        if image_detector.is_loaded():
            raw = await file.read()
            results["image"] = await image_detector.detect(raw)
        else:
            results["image"] = {"error": "Image model not loaded."}
    if not results:
        raise HTTPException(400, "Provide text (≥20 chars) and/or an image file.")

    # Composite credibility score
    scores = []
    if "text" in results and "ai_probability" in results["text"]:
        scores.append(results["text"]["ai_probability"])
    if "image" in results and "ai_probability" in results["image"]:
        scores.append(results["image"]["ai_probability"])
    if scores:
        composite = round(sum(scores) / len(scores), 4)
        results["composite_ai_probability"] = composite
        if composite >= 0.65:
            results["composite_verdict"] = "Likely AI-Generated Content"
        elif composite <= 0.35:
            results["composite_verdict"] = "Likely Authentic Content"
        else:
            results["composite_verdict"] = "Mixed / Uncertain"

    return results
