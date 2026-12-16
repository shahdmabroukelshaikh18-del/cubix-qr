const state = {
  currentScreen: "screen-splash",
  qrType: "social",
  socialPlatform: "Facebook",
  wifiSecurity: "WPA",
  colorIndex: 0,
  colorThemes: [
    { name: "Default Blue", dark: "#1e29c4", light: "#ffffff" },
    { name: "Ocean Cyan", dark: "#0077b6", light: "#ffffff" },
    { name: "Midnight Dark", dark: "#111827", light: "#ffffff" },
    { name: "Royal Indigo", dark: "#4338ca", light: "#ffffff" }
  ],
  prefs: {
    sound: true,
    vibration: true
  },
  user: {
    name: "Shahd Elshaikh",
    email: "shahd@cubixapp.com"
  },
  lastScan: {
    type: "URL",
    content: "https://cubixapp.com",
    time: "Just now"
  },
  historyFilter: "all",
  history: [
    {
      id: 1,
      kind: "created",
      type: "Social Media",
      title: "Facebook — Cubix",
      content: "https://facebook.com/cubixapp",
      time: "Today"
    },
    {
      id: 2,
      kind: "scanned",
      type: "URL",
      title: "Cubix Official Website",
      content: "https://cubixapp.com",
      time: "Today"
    }
  ]
};

function navigateTo(screenId) {
  const screens = document.querySelectorAll(".screen");
  screens.forEach((screen) => screen.classList.remove("active"));

  const target = document.getElementById(screenId);
  if (target) {
    target.classList.add("active");
    state.currentScreen = screenId;
  }

  const bottomNav = document.getElementById("bottom-nav");
  const mainScreens = ["screen-create", "screen-scan", "screen-history", "screen-settings"];
  if (bottomNav) {
    bottomNav.classList.toggle("visible", mainScreens.includes(screenId));
  }

  document.querySelectorAll("#bottom-nav .nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.target === screenId);
  });

  if (screenId === "screen-create") {
    updateLiveQR();
  } else if (screenId === "screen-scan") {
    renderScannerPreview();
  } else if (screenId === "screen-history") {
    renderHistoryList();
  }
}

function showToast(message) {
  const toast = document.getElementById("toast-banner");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);

  playFeedbackIfEnabled();
}

function playFeedbackIfEnabled() {
  if (state.prefs.vibration && typeof navigator.vibrate === "function") {
    navigator.vibrate(25);
  }
  if (!state.prefs.sound) return;

  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 740;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.07);
    setTimeout(() => ctx.close().catch(() => {}), 150);
  } catch (_) {
    // Ignore audio context errors on restricted devices
  }
}

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isHidden = input.type === "password";
  input.type = isHidden ? "text" : "password";
  if (btn) btn.textContent = isHidden ? "Hide" : "Show";
}

function handleLogin(event) {
  event.preventDefault();
  const emailInput = document.getElementById("login-email");
  if (emailInput && emailInput.value.trim()) {
    state.user.email = emailInput.value.trim();
    syncAccountUI();
  }
  showToast("Signed in to Cubix");
  navigateTo("screen-create");
}

function handleSignup(event) {
  event.preventDefault();
  const nameInput = document.getElementById("signup-name");
  const emailInput = document.getElementById("signup-email");
  if (nameInput && nameInput.value.trim()) {
    state.user.name = nameInput.value.trim();
  }
  if (emailInput && emailInput.value.trim()) {
    state.user.email = emailInput.value.trim();
  }
  syncAccountUI();
  showToast("Account created");
  navigateTo("screen-create");
}

function handleLogout() {
  showToast("Logged out");
  navigateTo("screen-login");
}

function syncAccountUI() {
  const nameDisplay = document.getElementById("account-display-name");
  const emailDisplay = document.getElementById("account-display-email");
  const nameInput = document.getElementById("account-name");
  const emailInput = document.getElementById("account-email");
  const avatar = document.querySelector("#screen-account .avatar-circle");

  if (nameDisplay) nameDisplay.textContent = state.user.name;
  if (emailDisplay) emailDisplay.textContent = state.user.email;
  if (nameInput) nameInput.value = state.user.name;
  if (emailInput) emailInput.value = state.user.email;
  if (avatar) {
    const parts = state.user.name.trim().split(/\s+/);
    avatar.textContent = ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "SE";
  }
}

function handleSaveAccount(event) {
  event.preventDefault();
  const nameInput = document.getElementById("account-name");
  const emailInput = document.getElementById("account-email");
  if (nameInput && nameInput.value.trim()) state.user.name = nameInput.value.trim();
  if (emailInput && emailInput.value.trim()) state.user.email = emailInput.value.trim();
  syncAccountUI();
  showToast("Profile updated");
}

function handleChangePassword(event) {
  event.preventDefault();
  const nextPass = document.getElementById("new-password")?.value || "";
  const confirmPass = document.getElementById("confirm-password")?.value || "";
  if (nextPass !== confirmPass) {
    showToast("Passwords do not match");
    return;
  }
  event.target.reset();
  showToast("Password updated");
  navigateTo("screen-settings");
}

function selectSocialPlatform(platform, defaultUrl, btn) {
  state.socialPlatform = platform;
  document.querySelectorAll("#create-panel-social .social-icon-btn").forEach((b) => {
    b.classList.remove("active");
  });
  if (btn) btn.classList.add("active");

  const input = document.getElementById("qr-social-input");
  if (input && defaultUrl) {
    input.value = defaultUrl.replace(/^https?:\/\//, "");
  }
  updateLiveQR();
}

function selectWifiSecurity(sec, btn) {
  state.wifiSecurity = sec;
  document.querySelectorAll("#create-panel-wifi .sec-pill").forEach((pill) => {
    pill.classList.remove("active");
  });
  if (btn) btn.classList.add("active");
  updateLiveQR();
}

function normalizeSocialOrUrlInput(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return "https://cubixapp.com";
  if (/^(https?:\/\/|mailto:|tel:|sms:)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^\+?[0-9\s\-()]{7,}$/.test(trimmed)) {
    const cleanedPhone = trimmed.replace(/[^\d+]/g, "");
    return `tel:${cleanedPhone}`;
  }
  return `https://${trimmed}`;
}

function getCurrentQRPayload() {
  const theme = state.colorThemes[state.colorIndex] || state.colorThemes[0];

  if (state.qrType === "social") {
    const raw = (document.getElementById("qr-social-input")?.value || "").trim() || "facebook.com/cubixapp";
    const payload = normalizeSocialOrUrlInput(raw);
    return {
      type: "Social Media",
      title: `${state.socialPlatform} QR`,
      payload,
      dark: theme.dark,
      light: theme.light
    };
  }

  if (state.qrType === "url") {
    const raw = (document.getElementById("qr-url-input")?.value || "").trim() || "https://cubixapp.com";
    const payload = normalizeSocialOrUrlInput(raw);
    return {
      type: "URL",
      title: payload,
      payload,
      dark: theme.dark,
      light: theme.light
    };
  }

  if (state.qrType === "wifi") {
    const ssid = (document.getElementById("qr-wifi-ssid")?.value || "").trim() || "Cubix_WiFi";
    const pass = document.getElementById("qr-wifi-password")?.value || "";
    const payload = `WIFI:T:${state.wifiSecurity};S:${ssid};P:${pass};;`;
    return {
      type: "Wi-Fi",
      title: `Wi-Fi: ${ssid}`,
      payload,
      dark: theme.dark,
      light: theme.light
    };
  }

  if (state.qrType === "contact") {
    const name = (document.getElementById("qr-contact-name")?.value || "").trim() || "Shahd Elshaikh";
    const phone = (document.getElementById("qr-contact-phone")?.value || "").trim() || "+201000000000";
    const email = (document.getElementById("qr-contact-email")?.value || "").trim() || "shahd@cubixapp.com";
    const payload = `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nTEL:${phone}\nEMAIL:${email}\nEND:VCARD`;
    return {
      type: "Contact",
      title: `Contact: ${name}`,
      payload,
      dark: theme.dark,
      light: theme.light
    };
  }

  const fileVal = (document.getElementById("qr-file-name")?.value || "").trim() || "cubix-presentation.pdf";
  return {
    type: "File",
    title: `File: ${fileVal}`,
    payload: fileVal,
    dark: theme.dark,
    light: theme.light
  };
}

function drawFallbackQR(container, text, size, darkColor, lightColor) {
  container.innerHTML = "";
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const cells = 21;
  const cellSize = Math.floor(size / cells);
  const offset = Math.floor((size - cells * cellSize) / 2);

  ctx.fillStyle = lightColor;
  ctx.fillRect(0, 0, size, size);

  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  function isFinder(r, c) {
    const topLeft = r < 7 && c < 7;
    const topRight = r < 7 && c >= cells - 7;
    const bottomLeft = r >= cells - 7 && c < 7;
    return topLeft || topRight || bottomLeft;
  }

  function drawFinder(startR, startC) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const border = r === 0 || r === 6 || c === 0 || c === 6;
        const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        ctx.fillStyle = border || center ? darkColor : lightColor;
        ctx.fillRect(offset + (startC + c) * cellSize, offset + (startR + r) * cellSize, cellSize, cellSize);
      }
    }
  }

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if (isFinder(r, c)) continue;
      const bit = ((hash >>> ((r * cells + c) % 24)) ^ (r * 31 + c * 17)) & 1;
      if (bit) {
        ctx.fillStyle = darkColor;
        ctx.fillRect(offset + c * cellSize, offset + r * cellSize, cellSize, cellSize);
      }
    }
  }

  drawFinder(0, 0);
  drawFinder(0, cells - 7);
  drawFinder(cells - 7, 0);
  container.appendChild(canvas);
}

function renderQRIntoElement(elementId, text, size, darkColor, lightColor) {
  const el = document.getElementById(elementId);
  if (!el) return;

  if (typeof QRCode !== "undefined") {
    el.innerHTML = "";
    try {
      new QRCode(el, {
        text,
        width: size,
        height: size,
        colorDark: darkColor,
        colorLight: lightColor,
        correctLevel: QRCode.CorrectLevel.M
      });
      return;
    } catch (_) {
      // Fallback below
    }
  }

  drawFallbackQR(el, text, size, darkColor, lightColor);
}

function updateLiveQR() {
  const data = getCurrentQRPayload();
  renderQRIntoElement("live-qr-box", data.payload, 156, data.dark, data.light);
}

function saveCurrentQR() {
  const data = getCurrentQRPayload();
  state.history.unshift({
    id: Date.now(),
    kind: "created",
    type: data.type,
    title: data.title,
    content: data.payload,
    time: "Just now"
  });
  showToast("Saved to History");
}

function downloadQR() {
  const box = document.getElementById("live-qr-box");
  if (!box) return;

  const canvas = box.querySelector("canvas");
  const img = box.querySelector("img");
  let dataUrl = "";

  if (canvas) {
    dataUrl = canvas.toDataURL("image/png");
  } else if (img && img.src) {
    dataUrl = img.src;
  }

  if (!dataUrl) {
    showToast("Generate a QR code first");
    return;
  }

  const link = document.createElement("a");
  link.href = dataUrl;
  link.download = `cubix-${state.qrType}-qr.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast("QR PNG downloaded");
}

function setScanMode(mode, btn) {
  document.querySelectorAll("#screen-scan .scan-mode-btn").forEach((b) => {
    b.classList.remove("active");
  });
  if (btn) btn.classList.add("active");
  showToast(`Scan mode: ${mode}`);
  renderScannerPreview();
}

function renderScannerPreview() {
  const theme = state.colorThemes[state.colorIndex] || state.colorThemes[0];
  renderQRIntoElement("scanner-qr-preview", state.lastScan.content, 148, theme.dark, theme.light);

  const preview = document.getElementById("scanner-qr-preview");
  if (preview) {
    preview.style.cursor = "pointer";
    preview.onclick = () => openScanResult(state.lastScan.type, state.lastScan.content);
  }
}

function simulateScan(kind) {
  const samples = {
    url: { type: "URL", content: "https://cubixapp.com/demo" },
    wifi: { type: "Wi-Fi", content: "WIFI:T:WPA;S:Cubix_Guest;P:cubix2026;;" },
    contact: { type: "Contact", content: "Shahd Elshaikh — +20 100 000 0000" }
  };
  const chosen = samples[kind] || samples.url;
  openScanResult(chosen.type, chosen.content);
}

function openScanResult(type, content) {
  state.lastScan = {
    type,
    content,
    time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  };

  const typeEl = document.getElementById("result-type");
  const contentEl = document.getElementById("result-content");
  const timeEl = document.getElementById("result-time");

  if (typeEl) typeEl.textContent = state.lastScan.type;
  if (contentEl) contentEl.textContent = state.lastScan.content;
  if (timeEl) timeEl.textContent = state.lastScan.time;

  navigateTo("screen-result");
}

function copyScanResult() {
  const text = state.lastScan.content || "";
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => showToast("Copied to clipboard")).catch(() => showToast("Copied"));
  } else {
    showToast("Copied");
  }
}

function saveScannedToHistory() {
  state.history.unshift({
    id: Date.now(),
    kind: "scanned",
    type: state.lastScan.type,
    title: `${state.lastScan.type} Scan`,
    content: state.lastScan.content,
    time: state.lastScan.time
  });
  showToast("Saved to History");
}

function filterHistory(filter, btn) {
  state.historyFilter = filter;
  document.querySelectorAll("#screen-history .filter-chip").forEach((chip) => {
    chip.classList.remove("active");
  });
  if (btn) btn.classList.add("active");
  renderHistoryList();
}

function renderHistoryList() {
  const container = document.getElementById("history-list");
  if (!container) return;

  const items = state.history.filter((item) => {
    if (state.historyFilter === "all") return true;
    return item.kind === state.historyFilter;
  });

  if (!items.length) {
    container.innerHTML = `<div class="card"><p class="history-item-sub">No items in ${state.historyFilter} history yet.</p></div>`;
    return;
  }

  container.innerHTML = items
    .map(
      (item) => `
      <div class="history-item-card">
        <div class="history-item-left" onclick="openScanResult('${escapeHtml(item.type)}', '${escapeHtml(item.content)}')">
          <div>
            <div class="history-item-title">${escapeHtml(item.title)}</div>
            <div class="history-item-sub">${escapeHtml(item.content)} • ${escapeHtml(item.time)}</div>
          </div>
        </div>
        <span class="settings-value-text">${escapeHtml(item.kind)}</span>
      </div>
    `
    )
    .join("");
}

function cycleQrColorTheme() {
  state.colorIndex = (state.colorIndex + 1) % state.colorThemes.length;
  const theme = state.colorThemes[state.colorIndex];
  const label = document.getElementById("qr-color-label");
  if (label) label.textContent = theme.name;
  updateLiveQR();
  renderScannerPreview();
  showToast(`QR Color: ${theme.name}`);
}

function togglePreference(key) {
  state.prefs[key] = !state.prefs[key];
  const label = key === "sound" ? "Scan Sound" : "Vibration";
  showToast(`${label} ${state.prefs[key] ? "ON" : "OFF"}`);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function initAllQRCodes() {
  const theme = state.colorThemes[state.colorIndex] || state.colorThemes[0];
  renderQRIntoElement("onboarding-qr-box", "https://cubixapp.com/start", 136, theme.dark, theme.light);
  updateLiveQR();
  renderScannerPreview();
  renderHistoryList();
}

document.addEventListener("DOMContentLoaded", () => {
  syncAccountUI();
  initAllQRCodes();

  if (typeof QRCode === "undefined") {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js";
    script.async = true;
    script.onload = initAllQRCodes;
    document.head.appendChild(script);
  }
});