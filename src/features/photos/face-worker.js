/* Détection des visages hors du fil principal (Web Worker) : pendant qu'elle tourne, l'écran reste fluide.
   Reçoit { id, url }, renvoie { id, W, H, faces } ou { id, error, fatal } (fatal : le détecteur ne peut pas
   démarrer ici, la page reprend alors l'ancienne méthode). */
const LIB = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/dist/face-api.esm.js';
const MODEL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.15/model/';

const noElement = () => {
  throw new Error('pas de DOM dans un worker');
};
let libP = null;
const lib = () =>
  libP ||
  (libP = (async () => {
    const f = await import(/* @vite-ignore */ LIB);
    // Pas de document dans un worker : face-api travaille sur des OffscreenCanvas.
    const env = {
      Canvas: OffscreenCanvas,
      CanvasRenderingContext2D: OffscreenCanvasRenderingContext2D,
      Image: class {},
      ImageData,
      Video: class {},
      createCanvasElement: () => new OffscreenCanvas(1, 1),
      createImageElement: noElement,
      createVideoElement: noElement,
      fetch: (...a) => fetch(...a),
      readFile: noElement,
    };
    if (f.env.setEnv) f.env.setEnv(env);
    else f.env.monkeyPatch(env);
    if (f.tf && f.tf.ready) await f.tf.ready();
    await f.nets.tinyFaceDetector.loadFromUri(MODEL);
    return f;
  })());

self.onmessage = async ({ data }) => {
  const { id, url } = data;
  let f;
  try {
    f = await lib();
  } catch (e) {
    self.postMessage({ id, error: String((e && e.message) || e), fatal: true });
    return;
  }
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (!res.ok) throw new Error('photo ' + res.status);
    const bmp = await createImageBitmap(await res.blob());
    const W = bmp.width,
      H = bmp.height;
    const input = f.tf.browser.fromPixels(bmp);
    bmp.close();
    let dets = [];
    try {
      for (const size of [416, 608]) {
        dets = await f.detectAllFaces(input, new f.TinyFaceDetectorOptions({ inputSize: size, scoreThreshold: 0.4 }));
        if (dets.length) break;
      }
    } finally {
      input.dispose();
    }
    const faces = dets.map((d) => ({ x: d.box.x, y: d.box.y, width: d.box.width, height: d.box.height, score: d.score }));
    self.postMessage({ id, W, H, faces });
  } catch (e) {
    self.postMessage({ id, error: String((e && e.message) || e) });
  }
};
