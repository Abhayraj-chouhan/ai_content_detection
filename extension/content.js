/**
 * Sentinel AI – Content Script
 * Displays a floating result card/toast on the active page.
 */

(() => {
  const CARD_ID = "sentinel-ai-floating-card";
  let lastContextMenuTarget = null;

  // Track which DOM element was right-clicked
  document.addEventListener("contextmenu", (e) => {
    lastContextMenuTarget = e.target;
  }, true);

  // Helper to locate the active video element
  function findActiveVideoElement() {
    let targetVideo = null;

    if (lastContextMenuTarget) {
      if (lastContextMenuTarget.tagName === "VIDEO") {
        targetVideo = lastContextMenuTarget;
      } else if (lastContextMenuTarget.querySelector) {
        targetVideo = lastContextMenuTarget.querySelector("video");
      }

      if (!targetVideo && lastContextMenuTarget.closest) {
        const container = lastContextMenuTarget.closest(
          ".video-player, .feed-shared-update-v2, .feed-shared-linkedin-video, article, section, [data-urn], div"
        );
        if (container) {
          targetVideo = container.querySelector("video");
        }
      }
    }

    if (!targetVideo) {
      const allVideos = Array.from(document.querySelectorAll("video"));
      targetVideo = allVideos.find((v) => !v.paused && v.currentTime > 0) || allVideos[0];
    }

    return targetVideo;
  }

  // Universal Video Element Verifier
  async function verifyVideoElement(targetVideo) {
    if (!targetVideo) {
      showCard(buildErrorHTML("No video detected under cursor or playing on screen."));
      return;
    }

    showCard(buildLoadingHTML("video"));

    // 1. Try canvas frame capture directly from decoded <video> element
    const capturedFrames = [];
    try {
      const canvas = document.createElement("canvas");
      canvas.width = Math.min(targetVideo.videoWidth || 640, 640);
      canvas.height = Math.min(targetVideo.videoHeight || 480, 480);
      const ctx = canvas.getContext("2d");

      ctx.drawImage(targetVideo, 0, 0, canvas.width, canvas.height);
      const frameData = canvas.toDataURL("image/jpeg", 0.85);

      if (frameData && frameData.length > 500) {
        capturedFrames.push(frameData);

        // If video is actively playing, capture 3 more frames over 900ms
        if (!targetVideo.paused) {
          for (let i = 0; i < 3; i++) {
            await new Promise((r) => setTimeout(r, 300));
            try {
              ctx.drawImage(targetVideo, 0, 0, canvas.width, canvas.height);
              capturedFrames.push(canvas.toDataURL("image/jpeg", 0.85));
            } catch (_) {
              break;
            }
          }
        }
      }
    } catch (err) {
      // Canvas was tainted by cross-origin video stream (CORS)
      console.log("Canvas capture tainted by CORS:", err.message);
    }

    if (capturedFrames.length > 0) {
      chrome.runtime.sendMessage({
        action: "scan-video-frames",
        frames: capturedFrames,
      });
      return;
    }

    // 2. Check if video has an accessible direct HTTP/HTTPS URL
    const src = targetVideo.currentSrc || targetVideo.src || targetVideo.querySelector("source")?.src;
    if (src && (src.startsWith("http://") || src.startsWith("https://"))) {
      chrome.runtime.sendMessage({ action: "scan-video-url", videoUrl: src });
      return;
    }

    // 3. Fallback: ask background service worker to capture the visible tab
    const rect = targetVideo.getBoundingClientRect();
    chrome.runtime.sendMessage({
      action: "scan-video-screen",
      rect: {
        x: Math.max(0, rect.x),
        y: Math.max(0, rect.y),
        width: rect.width,
        height: rect.height,
      },
    });
  }

  // Listen for messages from the background service worker
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.action === "trigger-video-verification") {
      const video = findActiveVideoElement();
      verifyVideoElement(video);
      sendResponse({ ok: true });
      return true;
    }

    if (msg.action === "trigger-image-verification") {
      const img = findActiveImageElement();
      verifyImageElement(img);
      sendResponse({ ok: true });
      return true;
    }

    if (msg.action === "get-target-video-url") {
      const targetVideo = findActiveVideoElement();
      const videoUrl = targetVideo
        ? targetVideo.currentSrc || targetVideo.src || targetVideo.querySelector("source")?.src || null
        : null;

      sendResponse({ videoUrl });
      return true;
    }

    if (msg.action !== "sentinel-result") return;

    if (msg.loading) {
      showCard(buildLoadingHTML(msg.type));
    } else if (msg.error) {
      showCard(buildErrorHTML(msg.message));
      autoHide(8000);
    } else if (msg.result) {
      showCard(buildResultHTML(msg.result));
      autoHide(15000);
    }
  });

  let hideTimer = null;

  function autoHide(ms) {
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => {
      const el = document.getElementById(CARD_ID);
      if (el) {
        el.style.opacity = "0";
        el.style.transform = "translateX(20px)";
        setTimeout(() => el.remove(), 300);
      }
    }, ms);
  }

  function showCard(innerHTML) {
    let card = document.getElementById(CARD_ID);
    if (!card) {
      card = document.createElement("div");
      card.id = CARD_ID;
      document.body.appendChild(card);
    }
    card.innerHTML = innerHTML;
    // Force reflow for animation
    card.style.opacity = "0";
    card.style.transform = "translateX(20px)";
    requestAnimationFrame(() => {
      card.style.opacity = "1";
      card.style.transform = "translateX(0)";
    });

    // Close button
    const closeBtn = card.querySelector("[data-sentinel-close]");
    if (closeBtn) {
      closeBtn.addEventListener("click", () => {
        clearTimeout(hideTimer);
        card.style.opacity = "0";
        card.style.transform = "translateX(20px)";
        setTimeout(() => card.remove(), 300);
      });
    }
  }

  function buildLoadingHTML(type) {
    const icon = type === "video" ? "🎬" : type === "image" ? "🖼️" : "📝";
    const text = type === "video"
      ? "Sampling video frames & scanning for deepfakes…"
      : `Analyzing ${type || "content"}…`;
    return `
      <div class="sentinel-header">
        <span class="sentinel-brand">🛡️ Sentinel AI</span>
        <button data-sentinel-close class="sentinel-close">✕</button>
      </div>
      <div class="sentinel-body sentinel-loading">
        <div class="sentinel-spinner"></div>
        <span>${icon} ${text}</span>
      </div>
    `;
  }

  function buildErrorHTML(message) {
    return `
      <div class="sentinel-header">
        <span class="sentinel-brand">🛡️ Sentinel AI</span>
        <button data-sentinel-close class="sentinel-close">✕</button>
      </div>
      <div class="sentinel-body">
        <div class="sentinel-error">⚠️ ${escapeHtml(message)}</div>
      </div>
    `;
  }

  function buildResultHTML(r) {
    const pct = Math.round((r.ai_probability || 0) * 100);
    const color = pct >= 65 ? "#f43f5e" : pct >= 35 ? "#f59e0b" : "#10b981";
    const bgColor = pct >= 65 ? "rgba(244,63,94,0.12)" : pct >= 35 ? "rgba(245,158,11,0.12)" : "rgba(16,185,129,0.12)";
    const icon = r.type === "video" ? "🎬" : r.type === "image" ? "🖼️" : "📝";

    let metaHTML = "";
    if (r.type === "video" && r.video_metadata) {
      const v = r.video_metadata;
      metaHTML = `
        <div class="sentinel-meta-grid">
          <span>⏱️ ${v.duration_sec || 0}s</span>
          <span>🎞️ ${v.fps || 0} FPS</span>
          <span>📐 ${v.resolution || ""}</span>
          <span>🔍 ${v.sampled_frames_count || 0} frames</span>
        </div>
        ${r.suspicious_frames_count > 0 ? `<div class="sentinel-flag-badge">🚩 ${r.suspicious_frames_count} frames flagged for manipulation</div>` : ""}
      `;
    }

    return `
      <div class="sentinel-header">
        <span class="sentinel-brand">🛡️ Sentinel AI</span>
        <button data-sentinel-close class="sentinel-close">✕</button>
      </div>
      <div class="sentinel-body">
        <div class="sentinel-gauge-row">
          <div class="sentinel-gauge" style="--pct: ${pct}; --color: ${color}">
            <svg viewBox="0 0 60 60">
              <circle cx="30" cy="30" r="25" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="4"/>
              <circle cx="30" cy="30" r="25" fill="none" stroke="${color}" stroke-width="4"
                stroke-dasharray="${2 * Math.PI * 25}"
                stroke-dashoffset="${2 * Math.PI * 25 * (1 - pct / 100)}"
                stroke-linecap="round" transform="rotate(-90 30 30)"
                style="filter: drop-shadow(0 0 4px ${color})"/>
            </svg>
            <span class="sentinel-gauge-text" style="color: ${color}">${pct}%</span>
          </div>
          <div class="sentinel-info">
            <div class="sentinel-verdict" style="background: ${bgColor}; color: ${color}; border: 1px solid ${color}40">
              ${icon} ${escapeHtml(r.verdict)}
            </div>
            <div class="sentinel-confidence">${r.confidence} Confidence${r.confidence_pct ? ` • ${r.confidence_pct}%` : ""}</div>
          </div>
        </div>
        ${metaHTML}
        <div class="sentinel-explanation">${escapeHtml(r.explanation || "")}</div>
        ${r.snippet ? `<div class="sentinel-snippet">"${escapeHtml(r.snippet.slice(0, 80))}${r.snippet.length > 80 ? "…" : ""}"</div>` : ""}
      </div>
    `;
  }

  // Helper to locate active image element
  function findActiveImageElement() {
    let targetImg = null;

    if (lastContextMenuTarget) {
      if (lastContextMenuTarget.tagName === "IMG") {
        targetImg = lastContextMenuTarget;
      } else if (lastContextMenuTarget.querySelector) {
        targetImg = lastContextMenuTarget.querySelector("img");
      }

      if (!targetImg && lastContextMenuTarget.closest) {
        const container = lastContextMenuTarget.closest(
          "article, .feed-shared-update-v2, .feed-shared-image, div, [data-urn]"
        );
        if (container) {
          targetImg = container.querySelector("img");
        }
      }
    }

    if (!targetImg) {
      const allImages = Array.from(document.querySelectorAll("img"));
      targetImg = allImages.find((img) => (img.offsetWidth > 150 && img.offsetHeight > 150)) || allImages[0];
    }

    return targetImg;
  }

  // Universal Image Element Verifier
  async function verifyImageElement(img) {
    if (!img) {
      showCard(buildErrorHTML("No image found under cursor or on this section of the page."));
      return;
    }

    showCard(buildLoadingHTML("image"));

    // 1. Try canvas extraction directly from rendered image in browser memory
    try {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width || 300;
      canvas.height = img.naturalHeight || img.height || 300;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
      if (dataUrl && dataUrl.length > 500) {
        chrome.runtime.sendMessage({ action: "scan-image-data", imageData: dataUrl });
        return;
      }
    } catch (err) {
      console.log("Canvas capture tainted by CORS, trying fallback:", err.message);
    }

    const src = img.currentSrc || img.src;

    // 2. Fallback: fetch image inside the webpage context (preserves cookies/referrer)
    if (src) {
      try {
        const res = await fetch(src, { mode: "cors" });
        if (res.ok) {
          const blob = await res.blob();
          const reader = new FileReader();
          reader.onloadend = () => {
            chrome.runtime.sendMessage({ action: "scan-image-data", imageData: reader.result });
          };
          reader.readAsDataURL(blob);
          return;
        }
      } catch (_) {}
    }

    // 3. Fallback: Ask background service worker to capture the visible tab
    const rect = img.getBoundingClientRect();
    chrome.runtime.sendMessage({
      action: "scan-video-screen",
      rect: {
        x: Math.max(0, rect.x),
        y: Math.max(0, rect.y),
        width: rect.width,
        height: rect.height,
      },
    });
  }

  function attachImageButtons() {
    const images = document.querySelectorAll("img");
    images.forEach((img) => {
      if (img.dataset.sentinelAttached) return;

      // Filter out tiny avatars, icons, badges
      const w = img.offsetWidth || img.naturalWidth || 0;
      const h = img.offsetHeight || img.naturalHeight || 0;
      if (w < 140 || h < 140) return;

      img.dataset.sentinelAttached = "true";

      const btn = document.createElement("button");
      btn.className = "sentinel-image-verify-btn";
      btn.innerHTML = "🛡️ Verify Image";
      btn.title = "Verify this image for AI generation using Sentinel AI";

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        verifyImageElement(img);
      });

      const parent = img.parentElement;
      if (parent) {
        if (getComputedStyle(parent).position === "static") {
          parent.style.position = "relative";
        }
        parent.classList.add("sentinel-img-wrapper");
        parent.appendChild(btn);
      }
    });
  }

  function attachVideoButtons() {
    const videos = document.querySelectorAll("video");
    videos.forEach((vid) => {
      if (vid.dataset.sentinelAttached) return;
      vid.dataset.sentinelAttached = "true";

      const btn = document.createElement("button");
      btn.className = "sentinel-video-verify-btn";
      btn.innerHTML = "🛡️ Verify Deepfake";
      btn.title = "Verify this video for deepfakes using Sentinel AI";

      btn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        verifyVideoElement(vid);
      });

      const parent = vid.parentElement;
      if (parent) {
        if (getComputedStyle(parent).position === "static") {
          parent.style.position = "relative";
        }
        parent.appendChild(btn);
      }
    });
  }

  setInterval(() => {
    attachVideoButtons();
    attachImageButtons();
  }, 2500);

  function escapeHtml(str) {
    if (!str) return "";
    return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
})();
