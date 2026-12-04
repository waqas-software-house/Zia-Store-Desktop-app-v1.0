// electron/devices/mobileScannerHtml.ts
// Fully offline-capable, high-performance mobile barcode scanner web app served over LAN

export function getMobileScannerHtml(localIp: string, port: number): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
  <meta name="theme-color" content="#090D16">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <title>Zia Store — Mobile POS Barcode Scanner</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-tap-highlight-color: transparent;
      user-select: none;
    }
    body {
      background-color: #090D16;
      color: #E2E8F0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      overflow-x: hidden;
    }
    header {
      padding: 14px 16px;
      background: linear-gradient(180deg, rgba(15, 23, 42, 0.95) 0%, rgba(15, 23, 42, 0.7) 100%);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .brand-icon {
      width: 34px;
      height: 34px;
      background: linear-gradient(135deg, #10B981, #059669);
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      box-shadow: 0 0 16px rgba(16, 185, 129, 0.35);
    }
    .brand-title {
      font-size: 14px;
      font-weight: 700;
      color: #FFFFFF;
      letter-spacing: -0.3px;
    }
    .brand-sub {
      font-size: 11px;
      color: #94A3B8;
    }
    .status-badge {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 9999px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.3px;
      transition: all 0.3s ease;
    }
    .status-connected {
      background: rgba(16, 185, 129, 0.15);
      color: #34D399;
      border: 1px solid rgba(16, 185, 129, 0.3);
    }
    .status-disconnected {
      background: rgba(239, 68, 68, 0.15);
      color: #F87171;
      border: 1px solid rgba(239, 68, 68, 0.3);
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: currentColor;
      box-shadow: 0 0 8px currentColor;
      animation: pulse 1.8s infinite;
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.4; transform: scale(0.85); }
    }

    /* Device identity bar */
    .device-bar {
      padding: 8px 16px;
      background: rgba(30, 41, 59, 0.5);
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      color: #94A3B8;
      border-bottom: 1px solid rgba(255, 255, 255, 0.05);
    }
    .device-name-input {
      background: transparent;
      border: none;
      color: #38BDF8;
      font-weight: 600;
      font-size: 12px;
      outline: none;
      text-align: right;
      max-width: 140px;
    }

    /* Viewfinder container */
    .scanner-viewport {
      position: relative;
      width: 100%;
      aspect-ratio: 4 / 3;
      max-height: 48vh;
      background: #000;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    canvas {
      display: none;
    }

    /* Reticle & laser */
    .reticle-box {
      position: absolute;
      width: 72%;
      height: 60%;
      border-radius: 16px;
      pointer-events: none;
      box-shadow: 0 0 0 9999px rgba(9, 13, 22, 0.65);
      transition: border-color 0.2s ease;
    }
    .reticle-corner {
      position: absolute;
      width: 24px;
      height: 24px;
      border: 3.5px solid #10B981;
    }
    .reticle-corner.tl { top: 0; left: 0; border-right: none; border-bottom: none; border-top-left-radius: 14px; }
    .reticle-corner.tr { top: 0; right: 0; border-left: none; border-bottom: none; border-top-right-radius: 14px; }
    .reticle-corner.bl { bottom: 0; left: 0; border-right: none; border-top: none; border-bottom-left-radius: 14px; }
    .reticle-corner.br { bottom: 0; right: 0; border-left: none; border-top: none; border-bottom-right-radius: 14px; }
    
    .scan-laser {
      position: absolute;
      left: 6%;
      right: 6%;
      height: 2px;
      background: linear-gradient(90deg, transparent, #34D399, #10B981, #34D399, transparent);
      box-shadow: 0 0 12px #10B981, 0 0 4px #FFFFFF;
      animation: scanLaser 2s ease-in-out infinite alternate;
    }
    @keyframes scanLaser {
      0% { top: 8%; opacity: 0.3; }
      50% { opacity: 1; }
      100% { top: 92%; opacity: 0.3; }
    }

    /* Flash highlight on scan */
    .scan-flash {
      position: absolute;
      inset: 0;
      background: rgba(16, 185, 129, 0.4);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;
    }
    .scan-flash.active {
      opacity: 1;
    }

    /* Controls Bar */
    .controls {
      display: flex;
      justify-content: center;
      gap: 16px;
      padding: 12px 16px;
      background: #0F172A;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    }
    .btn-circle {
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.12);
      color: #E2E8F0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 18px;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    .btn-circle:active {
      transform: scale(0.92);
      background: rgba(255, 255, 255, 0.15);
    }
    .btn-circle.active {
      background: #10B981;
      color: #FFFFFF;
      border-color: #34D399;
      box-shadow: 0 0 14px rgba(16, 185, 129, 0.5);
    }

    /* Content Area */
    .content {
      flex: 1;
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    /* Last scan card */
    .last-scan-card {
      background: linear-gradient(135deg, rgba(30, 41, 59, 0.7) 0%, rgba(15, 23, 42, 0.9) 100%);
      border: 1px solid rgba(16, 185, 129, 0.3);
      border-radius: 14px;
      padding: 14px 16px;
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
    }
    .card-label {
      font-size: 10px;
      font-weight: 700;
      color: #10B981;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      margin-bottom: 4px;
    }
    .last-barcode {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      font-size: 22px;
      font-weight: 800;
      color: #F8FAFC;
      letter-spacing: 1px;
      word-break: break-all;
    }
    .last-time {
      font-size: 11px;
      color: #94A3B8;
      margin-top: 4px;
    }

    /* Manual input card */
    .manual-card {
      background: rgba(30, 41, 59, 0.5);
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: 14px;
      padding: 12px 14px;
    }
    .manual-form {
      display: flex;
      gap: 8px;
      margin-top: 8px;
    }
    .manual-input {
      flex: 1;
      background: rgba(15, 23, 42, 0.8);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 10px;
      padding: 10px 14px;
      font-size: 14px;
      color: #FFFFFF;
      font-family: ui-monospace, monospace;
      outline: none;
    }
    .manual-input:focus {
      border-color: #10B981;
      box-shadow: 0 0 0 2px rgba(16, 185, 129, 0.2);
    }
    .btn-send {
      background: #10B981;
      color: #FFFFFF;
      border: none;
      border-radius: 10px;
      padding: 0 16px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .btn-send:active {
      background: #059669;
    }

    /* History list */
    .history-card {
      flex: 1;
      background: rgba(30, 41, 59, 0.3);
      border: 1px solid rgba(255, 255, 255, 0.06);
      border-radius: 14px;
      padding: 12px;
      display: flex;
      flex-direction: column;
      min-height: 120px;
    }
    .history-title {
      font-size: 11px;
      font-weight: 700;
      color: #94A3B8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
    }
    .history-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 6px;
      overflow-y: auto;
      max-height: 160px;
    }
    .history-item {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 6px 8px;
      background: rgba(15, 23, 42, 0.5);
      border-radius: 8px;
      font-size: 12px;
    }
    .history-barcode {
      font-family: ui-monospace, monospace;
      font-weight: 600;
      color: #E2E8F0;
    }
    .history-time {
      font-size: 10px;
      color: #64748B;
    }

    /* Permission & start overlay */
    .permission-overlay {
      position: absolute;
      inset: 0;
      background: rgba(9, 13, 22, 0.95);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 24px;
      text-align: center;
      z-index: 10;
    }
    .btn-large-start {
      background: linear-gradient(135deg, #10B981, #059669);
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 700;
      padding: 14px 28px;
      border-radius: 14px;
      border: none;
      cursor: pointer;
      box-shadow: 0 10px 25px rgba(16, 185, 129, 0.4);
      margin-top: 14px;
    }
  </style>
</head>
<body>
  <!-- Header -->
  <header>
    <div class="brand">
      <div class="brand-icon">📷</div>
      <div>
        <div class="brand-title">Zia Store Scanner</div>
        <div class="brand-sub">Counter 01 • Wireless POS</div>
      </div>
    </div>
    <div id="statusBadge" class="status-badge status-disconnected">
      <span class="pulse-dot"></span>
      <span id="statusText">Connecting...</span>
    </div>
  </header>

  <!-- Device identity -->
  <div class="device-bar">
    <span>Paired As:</span>
    <input type="text" id="deviceName" class="device-name-input" value="Android Phone" placeholder="Phone Name">
  </div>

  <!-- Camera Viewport -->
  <div class="scanner-viewport">
    <video id="video" playsinline autoplay muted></video>
    <canvas id="canvas"></canvas>

    <div class="reticle-box">
      <div class="reticle-corner tl"></div>
      <div class="reticle-corner tr"></div>
      <div class="reticle-corner bl"></div>
      <div class="reticle-corner br"></div>
      <div class="scan-laser"></div>
    </div>

    <div id="scanFlash" class="scan-flash"></div>

    <!-- Start / Camera Permission Overlay -->
    <div id="permissionOverlay" class="permission-overlay">
      <div style="font-size: 38px; margin-bottom: 8px;">📸</div>
      <h3 style="font-size: 16px; font-weight: 700; margin-bottom: 6px;">Camera Access</h3>
      <p style="font-size: 12px; color: #94A3B8; max-width: 240px; line-height: 1.4;">
        Tap below to activate your phone camera and start scanning barcodes instantly into Desktop POS.
      </p>
      <button id="btnStartCamera" class="btn-large-start">Start Camera Scanner</button>
    </div>
  </div>

  <!-- Action Controls -->
  <div class="controls">
    <button id="btnTorch" class="btn-circle" title="Flashlight">⚡</button>
    <button id="btnFlip" class="btn-circle" title="Switch Camera">🔄</button>
    <button id="btnAudio" class="btn-circle active" title="Sound Beep">🔔</button>
    <button id="btnVibrate" class="btn-circle active" title="Vibration">📳</button>
  </div>

  <!-- Content -->
  <div class="content">
    <!-- Last scan card -->
    <div class="last-scan-card">
      <div class="card-label">Last Scanned Barcode</div>
      <div id="lastBarcode" class="last-barcode">Waiting for scan...</div>
      <div id="lastTime" class="last-time">Point camera at any barcode or QR code</div>
    </div>

    <!-- Manual input -->
    <div class="manual-card">
      <div style="font-size: 11px; font-weight: 700; color: #94A3B8;">Manual Barcode / SKU</div>
      <form id="manualForm" class="manual-form">
        <input type="text" id="manualInput" class="manual-input" placeholder="Type barcode e.g. 0401" autocomplete="off">
        <button type="submit" class="btn-send">Send ➔</button>
      </form>
    </div>

    <!-- History list -->
    <div class="history-card">
      <div class="history-title">
        <span>Recent Scans</span>
        <span id="scanCount" style="color: #10B981; font-weight: 800;">0 Scans</span>
      </div>
      <ul id="historyList" class="history-list">
        <li style="color: #64748B; font-size: 11px; text-align: center; padding: 12px;">No barcodes scanned yet</li>
      </ul>
    </div>
  </div>

  <script>
    // Configuration
    const SERVER_HOST = window.location.hostname || '${localIp}';
    const SERVER_PORT = window.location.port || '${port}';
    const WS_URL = 'ws://' + SERVER_HOST + ':' + SERVER_PORT;
    const API_SCAN_URL = 'http://' + SERVER_HOST + ':' + SERVER_PORT + '/api/scan';

    // State
    let socket = null;
    let stream = null;
    let track = null;
    let barcodeDetector = null;
    let isTorchOn = false;
    let facingMode = 'environment';
    let soundEnabled = true;
    let vibrateEnabled = true;
    let lastScannedCode = '';
    let lastScanTime = 0;
    let scanCount = 0;
    let scanHistory = [];
    let isScanningActive = false;

    // Elements
    const video = document.getElementById('video');
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const statusBadge = document.getElementById('statusBadge');
    const statusText = document.getElementById('statusText');
    const deviceNameInput = document.getElementById('deviceName');
    const scanFlash = document.getElementById('scanFlash');
    const lastBarcodeEl = document.getElementById('lastBarcode');
    const lastTimeEl = document.getElementById('lastTime');
    const historyListEl = document.getElementById('historyList');
    const scanCountEl = document.getElementById('scanCount');
    const btnTorch = document.getElementById('btnTorch');
    const btnFlip = document.getElementById('btnFlip');
    const btnAudio = document.getElementById('btnAudio');
    const btnVibrate = document.getElementById('btnVibrate');
    const permissionOverlay = document.getElementById('permissionOverlay');
    const btnStartCamera = document.getElementById('btnStartCamera');
    const manualForm = document.getElementById('manualForm');
    const manualInput = document.getElementById('manualInput');

    // Load saved phone name
    const savedName = localStorage.getItem('zia_phone_name');
    if (savedName) {
      deviceNameInput.value = savedName;
    } else {
      const ua = navigator.userAgent;
      if (/Android/i.test(ua)) deviceNameInput.value = 'Android Scanner';
      else if (/iPhone/i.test(ua)) deviceNameInput.value = 'iPhone Scanner';
    }
    deviceNameInput.addEventListener('change', () => {
      localStorage.setItem('zia_phone_name', deviceNameInput.value.trim());
    });

    // ── Web Audio Synth Beep (100% offline, no mp3 required) ───────────────────
    let audioCtx = null;
    function playBeep() {
      if (!soundEnabled) return;
      try {
        if (!audioCtx) {
          audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1850, audioCtx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.25, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.09);
      } catch (e) {
        console.warn('Audio error:', e);
      }
    }

    // ── WebSocket Connection to Desktop POS ──────────────────────────────────
    function connectWebSocket() {
      try {
        statusText.innerText = 'Connecting...';
        statusBadge.className = 'status-badge status-disconnected';
        socket = new WebSocket(WS_URL);

        socket.onopen = () => {
          statusText.innerText = 'POS Online';
          statusBadge.className = 'status-badge status-connected';
          // Send handshake
          socket.send(JSON.stringify({
            type: 'register',
            name: deviceNameInput.value || 'Phone Scanner',
            userAgent: navigator.userAgent
          }));
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.type === 'scan_ack') {
              // Confirmed by desktop POS
            }
          } catch {}
        };

        socket.onclose = () => {
          statusText.innerText = 'Reconnecting...';
          statusBadge.className = 'status-badge status-disconnected';
          setTimeout(connectWebSocket, 2500);
        };

        socket.onerror = () => {
          socket.close();
        };
      } catch (err) {
        setTimeout(connectWebSocket, 3000);
      }
    }

    // ── Send Scan to Desktop POS (WebSocket with HTTP fallback) ─────────────
    function transmitScan(barcode) {
      const payload = {
        type: 'scan',
        barcode: barcode.trim(),
        deviceId: deviceNameInput.value || 'Phone Scanner',
        timestamp: new Date().toISOString()
      };

      let sent = false;
      if (socket && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify(payload));
        sent = true;
      }

      // HTTP fallback
      fetch(API_SCAN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => {});

      // UI Feedback
      handleScanFeedback(barcode);
    }

    // ── UI Feedback on Successful Scan ───────────────────────────────────────
    function handleScanFeedback(barcode) {
      playBeep();
      if (vibrateEnabled && navigator.vibrate) {
        navigator.vibrate([60, 40, 60]);
      }

      // Visual flash
      scanFlash.classList.add('active');
      setTimeout(() => scanFlash.classList.remove('active'), 180);

      // Update last scan card
      lastBarcodeEl.innerText = barcode;
      lastTimeEl.innerText = 'Sent to POS at ' + new Date().toLocaleTimeString();

      // Update history
      scanCount++;
      scanCountEl.innerText = scanCount + ' Scans';
      scanHistory.unshift({ barcode, time: new Date().toLocaleTimeString() });
      if (scanHistory.length > 25) scanHistory.pop();

      historyListEl.innerHTML = scanHistory.map(item => \`
        <li class="history-item">
          <span class="history-barcode">\${item.barcode}</span>
          <span class="history-time">\${item.time}</span>
        </li>
      \`).join('');
    }

    // ── Native Barcode Detector Setup ────────────────────────────────────────
    async function initBarcodeDetector() {
      if ('BarcodeDetector' in window) {
        try {
          const supportedFormats = await BarcodeDetector.getSupportedFormats();
          barcodeDetector = new BarcodeDetector({
            formats: supportedFormats.length ? supportedFormats : ['code_128', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_39', 'qr_code']
          });
          return true;
        } catch (e) {
          console.warn('BarcodeDetector init error:', e);
        }
      }
      return false;
    }

    // ── Start Camera Stream ──────────────────────────────────────────────────
    async function startCamera() {
      try {
        if (stream) {
          stream.getTracks().forEach(t => t.stop());
        }

        const constraints = {
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 }
          }
        };

        stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = stream;
        track = stream.getVideoTracks()[0];

        await video.play();
        permissionOverlay.style.display = 'none';
        isScanningActive = true;
        requestAnimationFrame(scanFrame);
      } catch (err) {
        alert('Camera access failed: ' + (err.message || 'Please grant camera permission'));
      }
    }

    // ── Frame Scanning Loop ──────────────────────────────────────────────────
    async function scanFrame() {
      if (!isScanningActive || video.readyState < 2) {
        requestAnimationFrame(scanFrame);
        return;
      }

      const now = Date.now();

      if (barcodeDetector) {
        try {
          const barcodes = await barcodeDetector.detect(video);
          if (barcodes && barcodes.length > 0) {
            const code = barcodes[0].rawValue;
            if (code && (code !== lastScannedCode || now - lastScanTime > 1500)) {
              lastScannedCode = code;
              lastScanTime = now;
              transmitScan(code);
            }
          }
        } catch (err) {}
      }

      requestAnimationFrame(scanFrame);
    }

    // ── Torch / Flashlight ───────────────────────────────────────────────────
    async function toggleTorch() {
      if (!track) return;
      try {
        const capabilities = track.getCapabilities?.() || {};
        if (capabilities.torch) {
          isTorchOn = !isTorchOn;
          await track.applyConstraints({ advanced: [{ torch: isTorchOn }] });
          btnTorch.classList.toggle('active', isTorchOn);
        } else {
          alert('Flashlight is not supported on this camera');
        }
      } catch (e) {
        alert('Could not toggle flashlight');
      }
    }

    // ── Flip Camera ──────────────────────────────────────────────────────────
    function flipCamera() {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startCamera();
    }

    // ── Event Listeners ──────────────────────────────────────────────────────
    btnStartCamera.addEventListener('click', () => {
      // Warm up audio context on user gesture
      if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      }
      startCamera();
    });

    btnTorch.addEventListener('click', toggleTorch);
    btnFlip.addEventListener('click', flipCamera);
    btnAudio.addEventListener('click', () => {
      soundEnabled = !soundEnabled;
      btnAudio.classList.toggle('active', soundEnabled);
    });
    btnVibrate.addEventListener('click', () => {
      vibrateEnabled = !vibrateEnabled;
      btnVibrate.classList.toggle('active', vibrateEnabled);
    });

    // Manual form submit
    manualForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = manualInput.value.trim();
      if (val) {
        transmitScan(val);
        manualInput.value = '';
      }
    });

    // Boot
    initBarcodeDetector();
    connectWebSocket();
  </script>
</body>
</html>
`;
}
