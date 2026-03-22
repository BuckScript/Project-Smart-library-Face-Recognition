// scripts/face.js — cepat: tinyFaceDetector + warmup
let loaded = false;
let warmed = false;
let tinyOpts = null;

export async function ensureModels() {
  if (loaded) return;
  if (typeof window.faceapi === 'undefined') {
    throw new Error('faceapi belum tersedia. Pastikan face-api.min.js dimuat di <head> sebelum scripts/face.js');
  }

  // Gunakan backend WebGL (paling cepat di browser)
  if (faceapi.tf?.getBackend && faceapi.tf.getBackend() !== 'webgl') {
    await faceapi.tf.setBackend('webgl');
  }
  if (faceapi.tf?.ready) await faceapi.tf.ready();

  const base = './models';
  // Model ringan & cepat
  await faceapi.nets.tinyFaceDetector.loadFromUri(base);
  await faceapi.nets.faceLandmark68Net.loadFromUri(base);
  await faceapi.nets.faceRecognitionNet.loadFromUri(base);

  tinyOpts = new faceapi.TinyFaceDetectorOptions({
    inputSize: 224,      // 160/192/224/320 — makin kecil makin cepat
    scoreThreshold: 0.5
  });

  loaded = true;
}

// panggil sekali setelah ensureModels() supaya “tembakan pertama” gak lemot
export async function warmupDetector() {
  if (warmed) return;
  const c = document.createElement('canvas');
  c.width = 224; c.height = 224;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000'; ctx.fillRect(0,0,c.width,c.height);
  try {
    await faceapi
      .detectSingleFace(c, tinyOpts)
      .withFaceLandmarks()
      .withFaceDescriptor();
  } catch (_) { /* no-op */ }
  warmed = true;
}

export async function detectDescriptorFromB64(dataUrl) {
  await ensureModels();
  if (!warmed) await warmupDetector();
  const img = await faceapi.fetchImage(dataUrl);
  const det = await faceapi
    .detectSingleFace(img, tinyOpts)
    .withFaceLandmarks()
    .withFaceDescriptor();
  return det?.descriptor || null;
}

export function makeMatcher(labeled, threshold = 0.6) {
  const arr = labeled.map(x =>
    new faceapi.LabeledFaceDescriptors(
      x.label,
      x.descriptors.map(d => new Float32Array(d))
    )
  );
  return new faceapi.FaceMatcher(arr, threshold);
}
