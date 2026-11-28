# AI Content Detection

Full-stack web application for detecting AI-generated **images** and **text** using pre-trained Keras deep-learning models.

| Layer | Stack |
|-------|-------|
| Frontend | React 19 · Vite · Tailwind CSS v4 · lucide-react · Axios |
| Backend | Python · FastAPI · Uvicorn · TensorFlow / Keras · Pillow |

---

## 📂 Project Structure

```
ai_content_detection/
├── backend/
│   ├── app/
│   │   ├── main.py                 # FastAPI routes, CORS, Pydantic schemas
│   │   ├── config.py               # Environment-driven configuration
│   │   └── services/
│   │       ├── image_detector.py    # Keras image model loading & inference
│   │       └── text_detector.py     # Keras text model loading & inference
│   ├── models/                     # ⬅ Place your .keras / .h5 files here
│   │   ├── image_model.keras
│   │   └── text_model.keras
│   ├── .env.example
│   ├── .env                        # Created from .env.example
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── history.js
│   │   └── components/
│   │       ├── ImageTab.jsx
│   │       ├── TextTab.jsx
│   │       ├── SideBySideTab.jsx
│   │       ├── StatusBar.jsx
│   │       ├── ProbabilityBar.jsx
│   │       ├── VerdictBadge.jsx
│   │       └── HistoryPanel.jsx
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
└── README.md
```

---

## 🚀 Quick Start

### 1. Place your Keras models

Copy your two trained model files into `backend/models/`:

| Model purpose | Expected filename | Override via `.env` |
|---|---|---|
| Image AI detection | `image_model.keras` (or `.h5`) | `IMAGE_MODEL_PATH` |
| Text AI detection | `text_model.keras` (or `.h5`) | `TEXT_MODEL_PATH` |

### 2. Configure the backend

```bash
cd backend
cp .env.example .env     # then edit .env
```

Key settings in `.env`:

| Variable | Default | Description |
|---|---|---|
| `IMAGE_TARGET_HEIGHT` / `WIDTH` | `32` | Resize dimensions to match your image model's input |
| `IMAGE_SCALE_MODE` | `rescale_1_255` | `rescale_1_255`, `preprocess_input`, or `0_to_255` |
| `TEXT_MAX_SEQ_LENGTH` | `256` | Max token sequence length for the text model |
| `IMAGE_HIGH_THRESHOLD` | `0.65` | Probability ≥ this → "Likely AI-Generated" |
| `IMAGE_LOW_THRESHOLD` | `0.35` | Probability ≤ this → "Likely Authentic / Camera" |
| `TEXT_HIGH_THRESHOLD` | `0.65` | Same logic for text |
| `TEXT_LOW_THRESHOLD` | `0.35` | Same logic for text |

### 3. Start the backend

```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API will be available at `http://localhost:8000`. Check `http://localhost:8000/health` to verify both models loaded.

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Opens at `http://localhost:5173`. The Vite dev server proxies `/api/*` and `/health` to the backend automatically.

---

## 🔌 API Endpoints

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Model status for image & text independently |
| `POST` | `/api/detect/image` | Multipart image upload → AI probability + forensics |
| `POST` | `/api/detect/text` | JSON `{ "text": "..." }` → AI probability + metrics |
| `POST` | `/api/analyze` | Combined: form-data with optional `text` + `file` |

---

## 🧠 How It Works

### Image Detection
1. Upload an image (PNG, JPG, WEBP, ≤ 20 MB).
2. The backend resizes it to `IMAGE_TARGET_HEIGHT × IMAGE_TARGET_WIDTH`, converts to RGB, applies the configured scaling, and runs the Keras model.
3. Returns AI probability, verdict, confidence, raw model output, and image forensics (dimensions, pixel stats, edge density, noise σ).

### Text Detection
1. Paste text (≥ 20 characters).
2. If the Keras model contains a `TextVectorization` layer, raw text is passed directly. Otherwise, a fallback `Tokenizer` tokenises and pads the input.
3. Returns AI probability, verdict, confidence, raw model output, linguistic metrics (burstiness, lexical diversity), and sentence-level highlights.

### Video Deepfake Detection
1. Upload `.mp4`, `.webm`, or `.mov` video files (up to 100 MB).
2. Uses OpenCV and FaceForensics++ fine-tuned MobileNetV2 to extract and score frames.
3. Generates frame-by-frame deepfake trajectories, timestamp markers, and multi-frame aggregation.

---

## ⚠️ Troubleshooting

| Symptom | Fix |
|---|---|
| `Image Model` badge shows ✗ | Check `IMAGE_MODEL_PATH` in `.env` points to a valid `.keras` / `.h5` file |
| `Text Model` badge shows ✗ | Check `TEXT_MODEL_PATH` in `.env` |
| Model loads but predictions are wrong | Verify `IMAGE_TARGET_HEIGHT/WIDTH`, `IMAGE_SCALE_MODE`, and `TEXT_MAX_SEQ_LENGTH` match your training pipeline |
| `compile=False` warning in logs | Benign — model loads without its optimizer, which is fine for inference |

---

## 📄 License

MIT

