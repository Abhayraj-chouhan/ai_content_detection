/**
 * Sentinel AI – Popup Script
 * Loads the latest scan result from chrome.storage.local and displays it.
 */

document.addEventListener("DOMContentLoaded", () => {
  chrome.storage.local.get("latestResult", (data) => {
    const r = data.latestResult;
    if (!r) return; // Keep the empty state

    const container = document.getElementById("content");
    const pct = Math.round((r.ai_probability || 0) * 100);
    const color = pct >= 65 ? "#f43f5e" : pct >= 35 ? "#f59e0b" : "#10b981";
    const bgColor = pct >= 65 ? "rgba(244,63,94,0.12)" : pct >= 35 ? "rgba(245,158,11,0.12)" : "rgba(16,185,129,0.12)";
    const icon = r.type === "video" ? "🎬 Video Deepfake" : r.type === "image" ? "🖼️ Image" : "📝 Text";
    const circumference = 2 * Math.PI * 25;
    const offset = circumference * (1 - pct / 100);

    let snippetHTML = "";
    if (r.snippet) {
      const truncated = r.snippet.length > 100 ? r.snippet.slice(0, 100) + "…" : r.snippet;
      snippetHTML = `<div class="snippet">"${escapeHtml(truncated)}"</div>`;
    }

    let timestampHTML = "";
    if (r.timestamp) {
      const d = new Date(r.timestamp);
      timestampHTML = `<div class="timestamp">${d.toLocaleString()}</div>`;
    }

    container.innerHTML = `
      <div class="result-card">
        <div class="result-type">${icon} Scan Result</div>
        <div class="gauge-row">
          <div class="gauge">
            <svg viewBox="0 0 60 60">
              <circle cx="30" cy="30" r="25" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="4"/>
              <circle cx="30" cy="30" r="25" fill="none" stroke="${color}" stroke-width="4"
                stroke-dasharray="${circumference}"
                stroke-dashoffset="${offset}"
                stroke-linecap="round" transform="rotate(-90 30 30)"
                style="filter: drop-shadow(0 0 4px ${color}); transition: stroke-dashoffset 0.8s ease"/>
            </svg>
            <span class="gauge-text" style="color: ${color}">${pct}%</span>
          </div>
          <div>
            <div class="verdict" style="background: ${bgColor}; color: ${color}; border: 1px solid ${color}40">
              ${escapeHtml(r.verdict)}
            </div>
            <div class="confidence">${r.confidence || ""} Confidence${r.confidence_pct ? ` • ${r.confidence_pct}%` : ""}</div>
          </div>
        </div>
        <div class="explanation">${escapeHtml(r.explanation || "")}</div>
        ${snippetHTML}
        ${timestampHTML}
      </div>
    `;
  });
});

function escapeHtml(str) {
  if (!str) return "";
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
