"""Text AI-detection service – enhanced with sentence-level scoring & linguistics."""

from __future__ import annotations

import logging
import math
import re
from collections import Counter
from typing import Any

import numpy as np

from app.config import (
    TEXT_HIGH_THRESHOLD,
    TEXT_LOW_THRESHOLD,
    TEXT_MAX_SEQ_LENGTH,
    TEXT_MODEL_PATH,
    TEXT_VOCAB_SIZE,
)

logger = logging.getLogger(__name__)

_model: Any = None
_input_shape: tuple | None = None
_tokenizer: Any = None
_has_text_vectorization: bool = False

# Common AI tell-phrases
AI_PHRASES = [
    "delves into", "it is important to note", "it's important to note",
    "in conclusion", "furthermore", "moreover", "in today's world",
    "in the realm of", "plays a crucial role", "crucial role",
    "it is worth noting", "testament to", "tapestry of",
    "multifaceted", "paradigm shift", "leverage", "utilize",
    "comprehensive overview", "in this article", "aims to",
    "shed light on", "navigating the", "landscape of",
    "ever-evolving", "game-changer", "pivotal role",
    "myriad of", "plethora of", "encompasses a wide",
    "not only but also", "stands as a",
]


def load_model() -> dict:
    global _model, _input_shape, _tokenizer, _has_text_vectorization
    path = TEXT_MODEL_PATH
    if not path.exists():
        logger.warning("Text model file not found: %s", path)
        return {"loaded": False, "error": f"File not found: {path}"}
    try:
        import tensorflow as tf
        try:
            _model = tf.keras.models.load_model(str(path))
        except Exception:
            _model = tf.keras.models.load_model(str(path), compile=False)
        _input_shape = tuple(_model.input_shape)
        _has_text_vectorization = any(
            layer.__class__.__name__ == "TextVectorization"
            for layer in _model.layers
        )
        if _has_text_vectorization:
            logger.info("Text model has TextVectorization layer.")
        else:
            _tokenizer = tf.keras.preprocessing.text.Tokenizer(
                num_words=TEXT_VOCAB_SIZE, oov_token="<OOV>"
            )
        logger.info("Text model loaded – input shape %s", _input_shape)
        return {"loaded": True, "input_shape": list(_input_shape),
                "has_text_vectorization": _has_text_vectorization}
    except Exception as exc:
        logger.exception("Failed to load text model")
        return {"loaded": False, "error": str(exc)}


def is_loaded() -> bool:
    return _model is not None

def get_input_shape():
    return list(_input_shape) if _input_shape else None


# ── Text splitting ───────────────────────────────────────────────────
_SENT_RE = re.compile(r'(?<=[.!?])\s+(?=[A-Z"\'])')

def _split_sentences(text: str) -> list[str]:
    sents = [s.strip() for s in _SENT_RE.split(text) if s.strip()]
    return sents if sents else [text.strip()]


# ── Model inference for a text chunk ─────────────────────────────────
def _predict_text(text: str) -> float:
    import tensorflow as tf
    if _has_text_vectorization:
        inp = tf.constant([text])
    elif _tokenizer is not None:
        _tokenizer.fit_on_texts([text])
        seqs = _tokenizer.texts_to_sequences([text])
        inp = tf.keras.preprocessing.sequence.pad_sequences(
            seqs, maxlen=TEXT_MAX_SEQ_LENGTH, padding="post", truncating="post"
        )
    else:
        inp = tf.constant([text])

    raw = _model.predict(inp, verbose=0)
    val = raw.tolist()
    p = float(val[0][0]) if isinstance(val[0], list) else float(val[0])
    return max(0.0, min(1.0, p))


# ── Sentence-level scoring ──────────────────────────────────────────
def _score_sentences(sentences: list[str], overall_prob: float) -> list[dict]:
    """Score each sentence individually through the model for the heatmap."""
    results = []
    for i, sent in enumerate(sentences):
        words = sent.split()
        wc = len(words)

        # Try to run individual sentences through model if they're long enough
        if wc >= 5:
            try:
                sent_prob = _predict_text(sent)
            except Exception:
                sent_prob = overall_prob
        else:
            # Very short sentences: blend with overall
            sent_prob = overall_prob

        # Detect AI tell-phrases in this sentence
        detected_phrases = []
        sent_lower = sent.lower()
        for phrase in AI_PHRASES:
            if phrase in sent_lower:
                detected_phrases.append(phrase)

        # Heuristic explanation
        if sent_prob >= 0.75:
            explanation = "High probability of AI generation. "
            if detected_phrases:
                explanation += f"Contains common AI phrases: {', '.join(detected_phrases[:3])}. "
            if wc > 15 and wc < 30:
                explanation += "Sentence length is typical of LLM output. "
        elif sent_prob >= 0.45:
            explanation = "Mixed signals; could be either human or AI. "
        else:
            explanation = "Appears natural and human-written. "
            if wc > 25:
                explanation += "Variable sentence length suggests human authorship. "

        results.append({
            "index": i,
            "text": sent,
            "word_count": wc,
            "ai_probability": round(sent_prob, 4),
            "detected_phrases": detected_phrases,
            "explanation": explanation.strip(),
        })
    return results


# ── Linguistic metrics ───────────────────────────────────────────────
def _compute_linguistics(text: str, sentences: list[str]) -> dict:
    words = text.split()
    word_count = len(words)
    words_lower = [w.lower().strip(".,!?;:'\"()[]{}") for w in words]
    words_clean = [w for w in words_lower if w]
    unique_words = set(words_clean)

    sent_count = max(len(sentences), 1)
    paragraphs = [p.strip() for p in text.split("\n\n") if p.strip()]
    para_count = max(len(paragraphs), 1)

    # Sentence lengths
    sent_lens = [len(s.split()) for s in sentences]
    avg_sent_len = round(np.mean(sent_lens), 1) if sent_lens else 0
    sent_len_std = round(float(np.std(sent_lens)), 2) if sent_lens else 0

    # Burstiness (coefficient of variation of sentence lengths)
    mean_sl = np.mean(sent_lens) if sent_lens else 1
    burstiness = round(float(np.std(sent_lens) / mean_sl) if mean_sl > 0 else 0, 3)

    # Lexical diversity (type-token ratio)
    lexical_diversity = round(len(unique_words) / len(words_clean), 3) if words_clean else 0

    # Structural uniformity (how similar are sentence lengths to each other; 1 = all same)
    if len(sent_lens) > 1:
        structural_uniformity = round(1.0 - min(1.0, sent_len_std / avg_sent_len) if avg_sent_len > 0 else 1.0, 3)
    else:
        structural_uniformity = 1.0

    # Perplexity approximation (using word frequency entropy)
    if words_clean:
        freq = Counter(words_clean)
        total = sum(freq.values())
        probs = [c / total for c in freq.values()]
        word_entropy = -sum(p * math.log2(p) for p in probs if p > 0)
        perplexity = round(2 ** word_entropy, 1)
    else:
        word_entropy = 0
        perplexity = 1.0

    # Repetitive AI phrases
    text_lower = text.lower()
    found_phrases = {}
    for phrase in AI_PHRASES:
        cnt = text_lower.count(phrase)
        if cnt > 0:
            found_phrases[phrase] = cnt
    total_ai_phrases = sum(found_phrases.values())

    # Vocabulary richness (Hapax legomena ratio)
    hapax = sum(1 for w, c in Counter(words_clean).items() if c == 1)
    hapax_ratio = round(hapax / len(words_clean), 3) if words_clean else 0

    return {
        "character_count": len(text),
        "word_count": word_count,
        "sentence_count": len(sentences),
        "paragraph_count": para_count,
        "avg_sentence_length": avg_sent_len,
        "sentence_length_std": sent_len_std,
        "burstiness": burstiness,
        "lexical_diversity": lexical_diversity,
        "structural_uniformity": structural_uniformity,
        "perplexity": perplexity,
        "word_entropy": round(word_entropy, 3),
        "hapax_ratio": hapax_ratio,
        "repetitive_phrases": found_phrases,
        "total_ai_phrase_count": total_ai_phrases,
        "unique_word_count": len(unique_words),
    }


# ── Verdict logic ────────────────────────────────────────────────────
def _verdict(prob: float) -> tuple[str, str]:
    if prob >= TEXT_HIGH_THRESHOLD:
        verdict = "Likely AI-Generated"
        conf = "High" if prob >= 0.85 else "Medium"
    elif prob <= TEXT_LOW_THRESHOLD:
        verdict = "Likely Human-Written"
        conf = "High" if prob <= 0.15 else "Medium"
    else:
        verdict = "Mixed / Uncertain"
        conf = "Low"
    return verdict, conf


# ── Public entry-point ───────────────────────────────────────────────
async def detect(text: str) -> dict:
    if _model is None:
        return {"error": "Text model is not loaded. Check server logs."}

    sentences = _split_sentences(text)
    linguistics = _compute_linguistics(text, sentences)

    # Overall prediction
    overall_prob = _predict_text(text)
    verdict, confidence = _verdict(overall_prob)

    # Sentence-level scoring
    scored_sentences = _score_sentences(sentences, overall_prob)

    # Score trajectory for chart (sentence index → AI probability)
    score_trajectory = [
        {"index": s["index"], "score": s["ai_probability"]}
        for s in scored_sentences
    ]

    explanation = (
        f"The text analysis yields an AI-generation probability of {overall_prob:.1%}. "
        f"Verdict: {verdict} (confidence: {confidence}). "
    )
    if linguistics["total_ai_phrase_count"] > 0:
        explanation += (
            f"Found {linguistics['total_ai_phrase_count']} common AI phrase(s). "
        )
    if linguistics["burstiness"] < 0.3:
        explanation += "Low sentence-length variance suggests uniform AI style. "
    if linguistics["lexical_diversity"] < 0.5:
        explanation += "Below-average lexical diversity. "

    return {
        "ai_probability": round(overall_prob, 4),
        "verdict": verdict,
        "confidence": confidence,
        "confidence_pct": round(overall_prob * 100 if overall_prob >= 0.5 else (1 - overall_prob) * 100, 1),
        "raw_model_output": [[round(overall_prob, 6)]],
        "metrics": linguistics,
        "highlighted_segments": scored_sentences,
        "score_trajectory": score_trajectory,
        "explanation": explanation.strip(),
    }
