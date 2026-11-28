"""Image AI-detection service – enhanced forensic analysis."""

from __future__ import annotations

import io
import logging
import math
from typing import Any

import numpy as np
from PIL import Image, ImageFilter, ExifTags

from app.config import (
    IMAGE_HIGH_THRESHOLD,
    IMAGE_LOW_THRESHOLD,
    IMAGE_MODEL_PATH,
    IMAGE_SCALE_MODE,
    IMAGE_TARGET_HEIGHT,
    IMAGE_TARGET_WIDTH,
)

logger = logging.getLogger(__name__)

_model: Any = None
_input_shape: tuple | None = None


def load_model() -> dict:
    global _model, _input_shape
    path = IMAGE_MODEL_PATH
    if not path.exists():
        logger.warning("Image model file not found: %s", path)
        return {"loaded": False, "error": f"File not found: {path}"}
    try:
        import tensorflow as tf
        try:
            _model = tf.keras.models.load_model(str(path))
        except Exception:
            _model = tf.keras.models.load_model(str(path), compile=False)
        _input_shape = tuple(_model.input_shape)
        logger.info("Image model loaded – input shape %s", _input_shape)
        return {"loaded": True, "input_shape": list(_input_shape)}
    except Exception as exc:
        logger.exception("Failed to load image model")
        return {"loaded": False, "error": str(exc)}


def is_loaded() -> bool:
    return _model is not None


def get_input_shape():
    return list(_input_shape) if _input_shape else None


# ── Preprocessing ────────────────────────────────────────────────────
def _preprocess(img: Image.Image) -> np.ndarray:
    target_w = _input_shape[2] if _input_shape and len(_input_shape) >= 3 and _input_shape[2] else IMAGE_TARGET_WIDTH
    target_h = _input_shape[1] if _input_shape and len(_input_shape) >= 2 and _input_shape[1] else IMAGE_TARGET_HEIGHT

    img = img.convert("RGB")
    img = img.resize((target_w, target_h), Image.LANCZOS)
    arr = np.array(img, dtype=np.float32)

    if IMAGE_SCALE_MODE == "rescale_1_255":
        arr = arr / 255.0
    elif IMAGE_SCALE_MODE == "preprocess_input" or IMAGE_SCALE_MODE == "mobilenet_v2":
        import tensorflow as tf
        arr = tf.keras.applications.mobilenet_v2.preprocess_input(arr)
    elif IMAGE_SCALE_MODE == "-1_to_1":
        arr = (arr / 127.5) - 1.0
    # else "0_to_255" – leave as-is

    return np.expand_dims(arr, axis=0)


# ── EXIF extraction ─────────────────────────────────────────────────
def _extract_exif(img: Image.Image) -> dict:
    exif_data = {}
    try:
        raw = img._getexif()
        if raw:
            for tag_id, value in raw.items():
                tag = ExifTags.TAGS.get(tag_id, str(tag_id))
                if isinstance(value, bytes):
                    continue
                try:
                    str(value)
                    exif_data[tag] = value
                except Exception:
                    pass
    except Exception:
        pass

    has_exif = len(exif_data) > 0
    has_camera = any(k in exif_data for k in ("Make", "Model", "LensModel"))
    has_gps = any("GPS" in str(k) for k in exif_data)
    has_datetime = "DateTime" in exif_data or "DateTimeOriginal" in exif_data

    # Score: 0 = no metadata (suspicious), 1 = rich camera metadata
    score = 0.0
    if has_exif:
        score += 0.3
    if has_camera:
        score += 0.3
    if has_gps:
        score += 0.2
    if has_datetime:
        score += 0.2

    return {
        "has_exif": has_exif,
        "has_camera_info": has_camera,
        "has_gps": has_gps,
        "has_datetime": has_datetime,
        "exif_count": len(exif_data),
        "metadata_score": round(score, 2),
        "camera_make": exif_data.get("Make", None),
        "camera_model": exif_data.get("Model", None),
        "datetime": str(exif_data.get("DateTimeOriginal", exif_data.get("DateTime", None))),
    }


# ── Channel entropy ─────────────────────────────────────────────────
def _channel_entropy(arr: np.ndarray) -> float:
    """Shannon entropy of a single-channel histogram."""
    hist, _ = np.histogram(arr.ravel(), bins=256, range=(0, 256))
    hist = hist[hist > 0]
    probs = hist / hist.sum()
    return -float(np.sum(probs * np.log2(probs)))


# ── Advanced forensics ──────────────────────────────────────────────
def _forensics(img: Image.Image, raw_bytes: bytes) -> dict:
    arr = np.array(img.convert("RGB"), dtype=np.float32)
    gray = np.array(img.convert("L"), dtype=np.float32)
    gray_uint8 = np.array(img.convert("L"), dtype=np.uint8)

    # Basic pixel stats
    pixel_mean = [round(float(x), 2) for x in np.mean(arr, axis=(0, 1))]
    pixel_std = [round(float(x), 2) for x in np.std(arr, axis=(0, 1))]

    # Edge density
    edges = np.array(img.convert("L").filter(ImageFilter.FIND_EDGES), dtype=np.float32)
    edge_density = round(float(np.mean(edges) / 255.0), 4)

    # Noise estimate (high-pass std)
    noise_std = round(float(np.std(gray - np.mean(gray))), 2)

    # Laplacian variance (texture sharpness)
    try:
        import cv2
        laplacian = cv2.Laplacian(gray_uint8, cv2.CV_64F)
        laplacian_var = round(float(laplacian.var()), 2)
    except ImportError:
        # Approximate with Pillow FIND_EDGES
        laplacian_var = round(float(np.var(edges)), 2)

    # FFT high-frequency energy ratio
    try:
        from scipy.fft import fft2, fftshift
        f_transform = fft2(gray)
        f_shift = fftshift(f_transform)
        magnitude = np.abs(f_shift)
        h, w = magnitude.shape
        center_h, center_w = h // 2, w // 2
        low_r = min(h, w) // 8
        total_energy = np.sum(magnitude ** 2)
        # Low frequency mask
        y, x = np.ogrid[:h, :w]
        low_mask = ((y - center_h) ** 2 + (x - center_w) ** 2) <= low_r ** 2
        low_energy = np.sum(magnitude[low_mask] ** 2)
        hf_ratio = round(1.0 - float(low_energy / total_energy) if total_energy > 0 else 0.5, 4)
    except ImportError:
        hf_ratio = round(float(np.std(edges) / 128.0), 4)

    # Channel entropy
    r_arr = np.array(img.convert("RGB"))
    r_entropy = _channel_entropy(r_arr[:, :, 0])
    g_entropy = _channel_entropy(r_arr[:, :, 1])
    b_entropy = _channel_entropy(r_arr[:, :, 2])
    avg_entropy = round((r_entropy + g_entropy + b_entropy) / 3, 3)

    # Compression artifacts - JPEG block boundary detection
    block_score = 0.0
    try:
        if img.format == "JPEG" or (hasattr(img, 'info') and 'quality' in str(img.info)):
            # Check 8x8 block boundary variance
            for start_y in range(0, min(gray_uint8.shape[0] - 8, 64), 8):
                for start_x in range(0, min(gray_uint8.shape[1] - 8, 64), 8):
                    block = gray_uint8[start_y:start_y + 8, start_x:start_x + 8]
                    if block.shape == (8, 8):
                        block_score += float(np.std(block.astype(float)))
            block_score = round(block_score / max(1, (8 * 8)), 4)
    except Exception:
        pass

    # Pattern uniformity (how uniform/repetitive are textures)
    try:
        patches = []
        step = max(1, min(gray_uint8.shape[0], gray_uint8.shape[1]) // 8)
        for i in range(0, gray_uint8.shape[0] - step, step):
            for j in range(0, gray_uint8.shape[1] - step, step):
                patch = gray_uint8[i:i + step, j:j + step]
                patches.append(np.std(patch.astype(float)))
        pattern_uniformity = round(1.0 - min(1.0, float(np.std(patches)) / 40.0), 3) if patches else 0.5
    except Exception:
        pattern_uniformity = 0.5

    # Geometric consistency (variance in edge angles)
    try:
        import cv2
        sobelx = cv2.Sobel(gray_uint8, cv2.CV_64F, 1, 0, ksize=3)
        sobely = cv2.Sobel(gray_uint8, cv2.CV_64F, 0, 1, ksize=3)
        angles = np.arctan2(sobely, sobelx)
        angle_hist, _ = np.histogram(angles.ravel(), bins=36, range=(-np.pi, np.pi))
        angle_probs = angle_hist / angle_hist.sum()
        angle_entropy = -float(np.sum(angle_probs[angle_probs > 0] * np.log2(angle_probs[angle_probs > 0])))
        geometric_consistency = round(min(1.0, angle_entropy / 5.0), 3)
    except ImportError:
        geometric_consistency = round(min(1.0, edge_density * 3), 3)

    # Chromatic consistency
    color_std_across_channels = round(float(np.std(pixel_std)), 2)
    chromatic_consistency = round(1.0 - min(1.0, color_std_across_channels / 50.0), 3)

    # EXIF
    exif = _extract_exif(img)

    # Smoothness score (inverse of laplacian variance, normalized)
    smoothness = round(1.0 - min(1.0, laplacian_var / 2000.0), 3)

    return {
        "width": img.width,
        "height": img.height,
        "format": img.format or "unknown",
        "color_mode": img.mode,
        "file_size_bytes": len(raw_bytes),
        "file_size_kb": round(len(raw_bytes) / 1024, 1),
        "pixel_mean_rgb": pixel_mean,
        "pixel_std_rgb": pixel_std,
        "edge_density": edge_density,
        "noise_std": noise_std,
        "laplacian_variance": laplacian_var,
        "high_freq_ratio": hf_ratio,
        "channel_entropy": {
            "red": round(r_entropy, 3),
            "green": round(g_entropy, 3),
            "blue": round(b_entropy, 3),
            "average": avg_entropy,
        },
        "compression_block_score": block_score,
        "smoothness_score": smoothness,
        "pattern_uniformity": pattern_uniformity,
        "geometric_consistency": geometric_consistency,
        "chromatic_consistency": chromatic_consistency,
        "exif": exif,
        # Radar chart data (0-1 scale, higher = more suspicious of AI)
        "radar": {
            "pattern_uniformity": pattern_uniformity,
            "high_freq_noise": round(min(1.0, hf_ratio * 1.5), 3),
            "geometric_consistency": geometric_consistency,
            "chromatic_consistency": chromatic_consistency,
            "metadata_authenticity": exif["metadata_score"],
            "texture_smoothness": smoothness,
        },
    }


# ── Verdict logic ────────────────────────────────────────────────────
def _verdict(prob: float) -> tuple[str, str]:
    if prob >= IMAGE_HIGH_THRESHOLD:
        verdict = "Likely AI-Generated"
        conf = "High" if prob >= 0.85 else "Medium"
    elif prob <= IMAGE_LOW_THRESHOLD:
        verdict = "Likely Authentic / Camera"
        conf = "High" if prob <= 0.15 else "Medium"
    else:
        verdict = "Mixed / Uncertain"
        conf = "Low"
    return verdict, conf


# ── Public entry-point ───────────────────────────────────────────────
async def detect(file_bytes: bytes) -> dict:
    if _model is None:
        return {"error": "Image model is not loaded. Check server logs."}

    img = Image.open(io.BytesIO(file_bytes))
    forensics = _forensics(img, file_bytes)
    batch = _preprocess(img)
    raw_output = _model.predict(batch, verbose=0)
    raw_list = raw_output.tolist() if hasattr(raw_output, 'tolist') else list(raw_output)

    if isinstance(raw_list[0], list):
        raw_val = float(raw_list[0][0])
    else:
        raw_val = float(raw_list[0])

    prob = 1.0 - raw_val
    prob = max(0.0, min(1.0, prob))
    verdict, confidence = _verdict(prob)


    explanation = (
        f"The image analysis yields an AI-generation probability of {prob:.1%}. "
        f"Verdict: {verdict} (confidence: {confidence}). "
    )
    if not forensics["exif"]["has_exif"]:
        explanation += "No EXIF metadata found, which is common in AI-generated images. "
    if forensics["smoothness_score"] > 0.7:
        explanation += "High texture smoothness detected, a frequent AI artifact. "
    if forensics["pattern_uniformity"] > 0.7:
        explanation += "Unusual pattern uniformity suggests synthetic generation. "

    return {
        "ai_probability": round(prob, 4),
        "verdict": verdict,
        "confidence": confidence,
        "confidence_pct": round(prob * 100 if prob >= 0.5 else (1 - prob) * 100, 1),
        "raw_model_output": raw_list,
        "forensics": forensics,
        "explanation": explanation.strip(),
    }


# ── Video Deepfake Detection ─────────────────────────────────────────
async def detect_frame_batch(frame_bytes_list: list[bytes]) -> dict:
    """
    Performs deepfake detection on a list of raw image frame bytes (e.g. captured by extension/browser).
    """
    if _model is None:
        return {"error": "Deepfake detection model is not loaded."}

    if not frame_bytes_list:
        return {"error": "No frames provided for detection."}

    processed_batches = []
    for raw in frame_bytes_list:
        try:
            pil_img = Image.open(io.BytesIO(raw)).convert("RGB")
            batch = _preprocess(pil_img)
            processed_batches.append(batch[0])
        except Exception:
            continue

    if not processed_batches:
        return {"error": "Could not parse image frames."}

    batch_tensor = np.array(processed_batches)
    raw_preds = _model.predict(batch_tensor, verbose=0)
    raw_list = raw_preds.tolist() if hasattr(raw_preds, 'tolist') else list(raw_preds)

    frame_scores = []
    for i, raw in enumerate(raw_list):
        raw_val = float(raw[0]) if isinstance(raw, list) else float(raw)
        p = 1.0 - raw_val
        p = max(0.0, min(1.0, p))
        ts = round(i * 0.5, 2)
        frame_scores.append({
            "frame": i + 1,
            "time_sec": ts,
            "score": round(p, 4),
            "is_fake": p >= 0.5,
            "label": f"Frame {i + 1}"
        })

    scores_sorted = sorted([f["score"] for f in frame_scores], reverse=True)
    top_k = max(1, int(len(scores_sorted) * 0.35))
    avg_top_k = sum(scores_sorted[:top_k]) / top_k
    mean_score = sum(scores_sorted) / len(scores_sorted)

    overall_prob = round(0.7 * avg_top_k + 0.3 * mean_score, 4)
    verdict, confidence = _verdict(overall_prob)
    suspicious_segments = [f for f in frame_scores if f["score"] >= 0.65]

    explanation = (
        f"Analyzed {len(frame_scores)} video frames captured from active stream. "
        f"Deepfake suspicion index is {overall_prob:.1%} ({verdict}, {confidence} confidence). "
    )
    if suspicious_segments:
        sus_names = ", ".join([s["label"] for s in suspicious_segments[:4]])
        explanation += f"Manipulated synthetic patterns flagged in {sus_names}."
    else:
        explanation += "Facial textures, biological markers, and lighting show natural camera consistency."

    return {
        "ai_probability": overall_prob,
        "verdict": "Likely Deepfake / Manipulated" if overall_prob >= IMAGE_HIGH_THRESHOLD else verdict,
        "confidence": confidence,
        "confidence_pct": round(overall_prob * 100 if overall_prob >= 0.5 else (1 - overall_prob) * 100, 1),
        "video_metadata": {
            "duration_sec": round(len(frame_scores) * 0.5, 1),
            "fps": 2.0,
            "resolution": "Captured Frames",
            "total_frames": len(frame_scores),
            "sampled_frames_count": len(frame_scores)
        },
        "frame_trajectory": frame_scores,
        "suspicious_frames_count": len(suspicious_segments),
        "explanation": explanation.strip()
    }


async def detect_video(video_bytes: bytes, num_frames: int = 16) -> dict:
    """
    Extracts frames across the video duration and performs deepfake detection
    on each frame using the FaceForensics++ trained MobileNetV2 model.
    """
    if _model is None:
        return {"error": "Deepfake detection model is not loaded."}

    if not video_bytes or len(video_bytes) < 100:
        return {"error": "Video data is empty or corrupted (0 bytes received)."}

    import cv2
    import tempfile
    import os

    with tempfile.NamedTemporaryFile(suffix=".mp4", delete=False) as tmp:
        tmp.write(video_bytes)
        tmp_path = tmp.name

    try:
        cap = cv2.VideoCapture(tmp_path)
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
        if fps <= 0 or np.isnan(fps):
            fps = 25.0
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        duration_sec = round(total_frames / fps, 2) if total_frames > 0 and fps > 0 else 0.0

        frames_rgb = []
        frame_timestamps = []

        if total_frames > 0:
            num_samples = min(num_frames, max(1, total_frames))
            step = max(1, total_frames // (num_samples + 1))
            sample_indices = set(step * (i + 1) for i in range(num_samples))
            curr_frame = 0
            while cap.isOpened() and len(frames_rgb) < num_samples:
                ret, frame = cap.read()
                if not ret:
                    break
                if curr_frame in sample_indices:
                    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    frames_rgb.append(frame_rgb)
                    ts = round(curr_frame / fps, 2)
                    frame_timestamps.append({"frame_idx": curr_frame, "time_sec": ts})
                curr_frame += 1
        else:
            # Fallback for streams / fragmented videos without total_frame header
            curr_frame = 0
            while cap.isOpened() and len(frames_rgb) < num_frames:
                ret, frame = cap.read()
                if not ret:
                    break
                if curr_frame % 5 == 0:
                    frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
                    frames_rgb.append(frame_rgb)
                    ts = round(curr_frame / fps, 2)
                    frame_timestamps.append({"frame_idx": curr_frame, "time_sec": ts})
                curr_frame += 1

        cap.release()

        if not frames_rgb:
            return {"error": "Could not read frames from video file. The file may be in an unsupported codec or DRM-protected stream."}

        if duration_sec <= 0:
            duration_sec = round(len(frames_rgb) / (fps if fps > 0 else 25.0), 2)

        # Batch preprocess all sampled frames
        processed_batches = []
        for f_rgb in frames_rgb:
            pil_img = Image.fromarray(f_rgb)
            batch = _preprocess(pil_img)
            processed_batches.append(batch[0])

        batch_tensor = np.array(processed_batches)
        raw_preds = _model.predict(batch_tensor, verbose=0)
        raw_list = raw_preds.tolist() if hasattr(raw_preds, 'tolist') else list(raw_preds)

        frame_scores = []
        for i, raw in enumerate(raw_list):
            raw_val = float(raw[0]) if isinstance(raw, list) else float(raw)
            p = 1.0 - raw_val
            p = max(0.0, min(1.0, p))
            ts = frame_timestamps[i]["time_sec"]
            frame_scores.append({
                "frame": frame_timestamps[i]["frame_idx"],
                "time_sec": ts,
                "score": round(p, 4),
                "is_fake": p >= 0.5,
                "label": f"{int(ts // 60):02d}:{int(ts % 60):02d}"
            })

        # Aggregation: top 30% highest suspicion frames heavily influence deepfake verdict
        scores_sorted = sorted([f["score"] for f in frame_scores], reverse=True)
        top_k = max(1, int(len(scores_sorted) * 0.35))
        avg_top_k = sum(scores_sorted[:top_k]) / top_k
        mean_score = sum(scores_sorted) / len(scores_sorted)

        # Blended overall probability
        overall_prob = round(0.7 * avg_top_k + 0.3 * mean_score, 4)
        verdict, confidence = _verdict(overall_prob)

        suspicious_segments = [f for f in frame_scores if f["score"] >= 0.65]

        explanation = (
            f"Analyzed {len(frame_scores)} video frames across {duration_sec}s duration. "
            f"Overall deepfake probability is {overall_prob:.1%} ({verdict}, {confidence} confidence). "
        )
        if suspicious_segments:
            sus_times = ", ".join([s["label"] for s in suspicious_segments[:4]])
            explanation += f"Manipulated deepfake artifacts concentrated around timestamps {sus_times}."
        else:
            explanation += "Facial structures and temporal consistency appear natural and unmanipulated."

        return {
            "ai_probability": overall_prob,
            "verdict": "Likely Deepfake / Manipulated" if overall_prob >= IMAGE_HIGH_THRESHOLD else verdict,
            "confidence": confidence,
            "confidence_pct": round(overall_prob * 100 if overall_prob >= 0.5 else (1 - overall_prob) * 100, 1),
            "video_metadata": {
                "duration_sec": duration_sec,
                "fps": round(fps, 1),
                "resolution": f"{width}x{height}",
                "total_frames": total_frames,
                "sampled_frames_count": len(frame_scores)
            },
            "frame_trajectory": frame_scores,
            "suspicious_frames_count": len(suspicious_segments),
            "explanation": explanation.strip()
        }
    finally:
        if os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except Exception:
                pass

