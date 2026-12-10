// Decides whether the 3D desk may load, and handles WebGL context loss.
export function wants3D(win = window) {
  try {
    if (win.innerWidth <= 720) return false;
    if (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const c = win.document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function onContextLost(canvas, fallback) {
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fallback(); }, { once: true });
}

// The walking gallery runs on phones too; it only needs WebGL and a visitor who has not asked for less motion.
export function wantsGallery(win = window) {
  try {
    if (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const c = win.document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}
