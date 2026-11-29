/**
 * Sentinel AI – Manifest V3 Background Service Worker
 *
 * IMPORTANT: All chrome.* event listeners MUST be registered synchronously
 * at the top level so MV3 event wake-ups work reliably.
 *
 * CORS NOTE: Your FastAPI backend must allow chrome-extension:// origins.
 * Add "chrome-extension://*" to CORS_ORIGINS in backend/.env, or use
 * allow_origins=["*"] during development.
 */

// ── API Configuration ────────────────────────────────────────────────
// For production distribution: set this to your deployed backend URL.
// For local development: keep "http://localhost:8000".
// Example: const API_BASE = "https://api.yourdomain.com";
const API_BASE = "http://127.0.0.1:8000";

// ── Context Menu Registration (MV3 safe: onInstalled ONLY) ────────
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "sentinel-check-text",
      title: "🛡️ Check Selected Text for AI",
      contexts: ["selection"],
    });

    chrome.contextMenus.create({
      id: "sentinel-check-image",
      title: "🛡️ Check Image for AI",
      contexts: ["image"],
    });

    chrome.contextMenus.create({
      id: "sentinel-check-video",
      title: "🛡️ Verify Video for Deepfakes",
      contexts: ["video", "all"],
    });
  });
});

// ── Context Menu Click Handler (synchronous, top-level) ─────────────
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab || !tab.id) return;

  if (info.menuItemId === "sentinel-check-text") {
    await handleTextCheck(info.selectionText, tab);
  } else if (info.menuItemId === "sentinel-check-image") {
    chrome.tabs.sendMessage(tab.id, { action: "trigger-image-verification" }, (response) => {
      if (chrome.runtime.lastError || !response) {
        if (info.srcUrl) {
          handleImageCheck(info.srcUrl, tab);
        }
      }
    });
  } else if (info.menuItemId === "sentinel-check-video") {
    // Notify content script to capture target video frames or URL
    chrome.tabs.sendMessage(tab.id, { action: "trigger-video-verification" }, (response) => {
      if (chrome.runtime.lastError || !response) {
        // Fallback: If content script didn't answer, try direct srcUrl if available
        if (info.srcUrl && !info.srcUrl.startsWith("blob:")) {
          handleVideoCheck(info.srcUrl, tab);
        } else {
          // Attempt visible screen capture of the page
          handleScreenVideoCheck(tab, null);
        }
      }
    });
  }
});

// ── Message listener for popup & content script queries ────────────
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === "get-latest-result") {
    chrome.storage.local.get("latestResult", (data) => {
      sendResponse(data.latestResult || null);
    });
    return true;
  } else if (msg.action === "scan-video-url") {
    handleVideoCheck(msg.videoUrl, sender.tab);
  } else if (msg.action === "scan-video-frames") {
    handleFramesCheck(msg.frames, sender.tab);
  } else if (msg.action === "scan-video-screen") {
    handleScreenVideoCheck(sender.tab, msg.rect);
  } else if (msg.action === "scan-image-url") {
    handleImageCheck(msg.imageUrl, sender.tab);
  } else if (msg.action === "scan-image-data") {
    handleImageDataCheck(msg.imageData, sender.tab);
  }
});

// ── Image Data (Base64/Canvas) Detection ────────────────────────────
async function handleImageDataCheck(dataUrl, tab) {
  sendToTab(tab.id, { loading: true, type: "image" });

  try {
    const imgRes = await fetch(dataUrl);
    const blob = await imgRes.blob();
    const file = new File([blob], "image.jpg", { type: "image/jpeg" });
    const form = new FormData();
    form.append("file", file);

    const res = await fetch(`${API_BASE}/api/detect/image`, {
      method: "POST",
      body: form,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error ${res.status}`);
    }

    const result = await res.json();
    const payload = {
      type: "image",
      ai_probability: result.ai_probability,
      verdict: result.verdict,
      confidence: result.confidence,
      confidence_pct: result.confidence_pct,
      explanation: result.explanation,
      timestamp: new Date().toISOString(),
    };

    chrome.storage.local.set({ latestResult: payload });
    sendToTab(tab.id, { loading: false, result: payload });
  } catch (err) {
    sendToTab(tab.id, {
      loading: false,
      error: true,
      message: `${err.message}`,
    });
  }
}

// ── Frame Batch Detection ───────────────────────────────────────────
async function handleFramesCheck(frames, tab) {
  if (!frames || frames.length === 0) {
    sendToTab(tab.id, { error: true, message: "No video frames could be captured." });
    return;
  }

  sendToTab(tab.id, { loading: true, type: "video" });

  try {
    const form = new FormData();
    for (let i = 0; i < frames.length; i++) {
      const dataUrl = frames[i];
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      form.append("files", blob, `frame_${i + 1}.jpg`);
    }

    const res = await fetch(`${API_BASE}/api/detect/frames`, {
      method: "POST",
      body: form,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error ${res.status}`);
    }

    const result = await res.json();
    const payload = {
      type: "video",
      ai_probability: result.ai_probability,
      verdict: result.verdict,
      confidence: result.confidence,
      confidence_pct: result.confidence_pct,
      video_metadata: result.video_metadata,
      suspicious_frames_count: result.suspicious_frames_count,
      frame_trajectory: result.frame_trajectory,
      explanation: result.explanation,
      timestamp: new Date().toISOString(),
    };

    chrome.storage.local.set({ latestResult: payload });
    sendToTab(tab.id, { loading: false, result: payload });
  } catch (err) {
    sendToTab(tab.id, {
      loading: false,
      error: true,
      message: `${err.message}`,
    });
  }
}

// ── Screen Video Capture Fallback ───────────────────────────────────
function handleScreenVideoCheck(tab, rect) {
  sendToTab(tab.id, { loading: true, type: "video" });

  chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 90 }, async (dataUrl) => {
    if (chrome.runtime.lastError || !dataUrl) {
      sendToTab(tab.id, {
        loading: false,
        error: true,
        message: "Could not capture video playback frame from browser tab.",
      });
      return;
    }

    await handleFramesCheck([dataUrl], tab);
  });
}

// ── Text Detection ──────────────────────────────────────────────────
async function handleTextCheck(text, tab) {
  if (!text || text.trim().length < 20) {
    sendToTab(tab.id, {
      error: true,
      message: "Please select at least 20 characters of text.",
    });
    return;
  }

  sendToTab(tab.id, { loading: true, type: "text" });

  try {
    const res = await fetch(`${API_BASE}/api/detect/text`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: text.trim() }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error ${res.status}`);
    }

    const result = await res.json();
    const payload = {
      type: "text",
      ai_probability: result.ai_probability,
      verdict: result.verdict,
      confidence: result.confidence,
      confidence_pct: result.confidence_pct,
      explanation: result.explanation,
      snippet: text.slice(0, 120),
      timestamp: new Date().toISOString(),
    };

    chrome.storage.local.set({ latestResult: payload });
    sendToTab(tab.id, { loading: false, result: payload });
  } catch (err) {
    sendToTab(tab.id, {
      loading: false,
      error: true,
      message: `Backend error: ${err.message}. Is FastAPI running on localhost:8000?`,
    });
  }
}

// ── Image Detection ─────────────────────────────────────────────────
async function handleImageCheck(srcUrl, tab) {
  if (!srcUrl) {
    sendToTab(tab.id, { error: true, message: "No image URL found." });
    return;
  }

  sendToTab(tab.id, { loading: true, type: "image" });

  try {
    // Fetch the image as a blob from the service worker
    // (service worker has host_permissions for <all_urls>)
    const imgRes = await fetch(srcUrl);
    if (!imgRes.ok) {
      throw new Error(`Could not fetch image (HTTP ${imgRes.status}). The site may block external access.`);
    }

    const blob = await imgRes.blob();

    // Determine a filename from the URL or default
    const urlPath = new URL(srcUrl).pathname;
    const ext = urlPath.split(".").pop()?.toLowerCase() || "jpg";
    const validExt = ["png", "jpg", "jpeg", "webp"].includes(ext) ? ext : "jpg";
    const filename = `image.${validExt}`;

    // Determine content type
    let contentType = blob.type;
    if (!contentType || contentType === "application/octet-stream") {
      const typeMap = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp" };
      contentType = typeMap[validExt] || "image/jpeg";
    }

    const file = new File([blob], filename, { type: contentType });
    const form = new FormData();
    form.append("file", file);

    const res = await fetch(`${API_BASE}/api/detect/image`, {
      method: "POST",
      body: form,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error ${res.status}`);
    }

    const result = await res.json();
    const payload = {
      type: "image",
      ai_probability: result.ai_probability,
      verdict: result.verdict,
      confidence: result.confidence,
      confidence_pct: result.confidence_pct,
      explanation: result.explanation,
      imageUrl: srcUrl.slice(0, 200),
      timestamp: new Date().toISOString(),
    };

    chrome.storage.local.set({ latestResult: payload });
    sendToTab(tab.id, { loading: false, result: payload });
  } catch (err) {
    sendToTab(tab.id, {
      loading: false,
      error: true,
      message: `${err.message}`,
    });
  }
}

// ── Video Deepfake Detection ────────────────────────────────────────
async function handleVideoCheck(srcUrl, tab) {
  if (!srcUrl) {
    sendToTab(tab.id, { error: true, message: "No video URL found." });
    return;
  }

  sendToTab(tab.id, { loading: true, type: "video" });

  try {
    const videoRes = await fetch(srcUrl);
    if (!videoRes.ok) {
      throw new Error(`Could not fetch video (HTTP ${videoRes.status}). The site may block external downloads.`);
    }

    const blob = await videoRes.blob();
    let urlPath = "";
    try {
      urlPath = new URL(srcUrl).pathname;
    } catch (_) {
      urlPath = "video.mp4";
    }

    const ext = urlPath.split(".").pop()?.toLowerCase() || "mp4";
    const validExt = ["mp4", "webm", "mov", "avi"].includes(ext) ? ext : "mp4";
    const filename = `video.${validExt}`;

    let contentType = blob.type;
    if (!contentType || contentType === "application/octet-stream") {
      contentType = validExt === "webm" ? "video/webm" : "video/mp4";
    }

    const file = new File([blob], filename, { type: contentType });
    const form = new FormData();
    form.append("file", file);

    const res = await fetch(`${API_BASE}/api/detect/video`, {
      method: "POST",
      body: form,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || `Server error ${res.status}`);
    }

    const result = await res.json();
    const payload = {
      type: "video",
      ai_probability: result.ai_probability,
      verdict: result.verdict,
      confidence: result.confidence,
      confidence_pct: result.confidence_pct,
      video_metadata: result.video_metadata,
      suspicious_frames_count: result.suspicious_frames_count,
      frame_trajectory: result.frame_trajectory,
      explanation: result.explanation,
      videoUrl: srcUrl.slice(0, 200),
      timestamp: new Date().toISOString(),
    };

    chrome.storage.local.set({ latestResult: payload });
    sendToTab(tab.id, { loading: false, result: payload });
  } catch (err) {
    sendToTab(tab.id, {
      loading: false,
      error: true,
      message: `${err.message}`,
    });
  }
}

// ── Send message to content script in a tab ─────────────────────────
function sendToTab(tabId, payload) {
  chrome.tabs.sendMessage(tabId, { action: "sentinel-result", ...payload }).catch(() => {
    // Content script might not be injected; try programmatic injection
    chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    }).then(() => {
      chrome.scripting.insertCSS({ target: { tabId }, files: ["content.css"] }).catch(() => {});
      // Retry after injection
      setTimeout(() => {
        chrome.tabs.sendMessage(tabId, { action: "sentinel-result", ...payload }).catch(() => {});
      }, 300);
    }).catch(() => {});
  });
}
