// scripts/utils.js — util DOM, kamera, dan kompres gambar

// ===== DOM helpers =====
export const qs = (sel, root = document) => root.querySelector(sel);
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ===== Kamera =====
let currentStream = null;

export async function startCamera(videoEl, preferredFacing = 'user') {
  stopCamera(videoEl);

  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error('Browser tidak mendukung getUserMedia. Coba Chrome/Edge terbaru.');
  }

  // agar autoplay lancar
  videoEl.setAttribute('playsinline', 'true');
  videoEl.setAttribute('autoplay', 'true');
  videoEl.muted = true;

  const base = {
    audio: false,
    video: {
      width:  { ideal: 640 },
      height: { ideal: 480 },
      frameRate: { ideal: 30, max: 30 },
    }
  };

  let constraints = structuredClone(base);
  constraints.video.facingMode = { ideal: preferredFacing };

  try {
    currentStream = await navigator.mediaDevices.getUserMedia(constraints);
  } catch {
    try {
      constraints = structuredClone(base);
      delete constraints.video.facingMode;
      currentStream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch {
      const cams = await listVideoDevices();
      const back = cams.find(c => /back|rear|environment/i.test(c.label));
      constraints = structuredClone(base);
      if (back) constraints.video.deviceId = { exact: back.deviceId };
      currentStream = await navigator.mediaDevices.getUserMedia(constraints);
    }
  }

  videoEl.srcObject = currentStream;
  await videoEl.play().catch(() => {});
  if (!videoEl.videoWidth || !videoEl.videoHeight) {
    await new Promise(res => {
      const onMeta = () => { videoEl.removeEventListener('loadedmetadata', onMeta); res(); };
      videoEl.addEventListener('loadedmetadata', onMeta, { once: true });
      setTimeout(res, 1500);
    });
  }
  if (!videoEl.videoWidth || !videoEl.videoHeight) {
    // fallback ukuran default
    Object.defineProperty(videoEl, 'videoWidth',  { value: 640, configurable: true });
    Object.defineProperty(videoEl, 'videoHeight', { value: 480, configurable: true });
  }
  return currentStream;
}

export function stopCamera(videoEl) {
  try {
    const stream = videoEl?.srcObject || currentStream;
    if (stream?.getTracks) stream.getTracks().forEach(t => t.stop());
  } catch {}
  if (videoEl) videoEl.srcObject = null;
  currentStream = null;
}

export async function listVideoDevices() {
  try {
    if (!currentStream) {
      try { await navigator.mediaDevices.getUserMedia({ video: true, audio: false }); } catch {}
    }
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter(d => d.kind === 'videoinput');
  } catch {
    return [];
  }
}

export async function ensureCameraPermission() {
  if (!navigator.permissions?.query) return;
  try {
    const res = await navigator.permissions.query({ name: 'camera' });
    if (res.state === 'denied') {
      throw new Error('Izin kamera ditolak. Buka Site settings → Allow Camera.');
    }
  } catch {}
}

// ===== Gambar: capture dari video (downscale) =====
export function captureDownscaledDataUrl(videoEl, size = 224, quality = 0.6) {
  // skala sehingga sisi terpanjang = size
  const vw = videoEl.videoWidth || 640;
  const vh = videoEl.videoHeight || 480;
  const longSide = Math.max(vw, vh);
  const scale = size / longSide;
  const nw = Math.max(1, Math.round(vw * scale));
  const nh = Math.max(1, Math.round(vh * scale));

  const c = document.createElement('canvas');
  c.width = nw; c.height = nh;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, nw, nh);
  ctx.drawImage(videoEl, 0, 0, nw, nh);
  return c.toDataURL('image/jpeg', quality);
}

// ===== Gambar: kompres file (sampul buku) =====
export async function fileToDownscaledDataUrl(file, maxSize = 320, quality = 0.7) {
  const dataUrl = await new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = rej;
    fr.readAsDataURL(file);
  });
  const img = await new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = dataUrl;
  });

  const w = img.naturalWidth, h = img.naturalHeight;
  const scale = Math.min(1, maxSize / Math.max(w, h));
  const nw = Math.max(1, Math.round(w * scale));
  const nh = Math.max(1, Math.round(h * scale));

  const c = document.createElement('canvas');
  c.width = nw; c.height = nh;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, nw, nh);
  return c.toDataURL('image/jpeg', quality);
}
