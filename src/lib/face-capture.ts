/**
 * Tiny shared handle to FaceGuard's live <video> element. Kept separate from
 * the heavy face-guard.ts (face-api / COCO-SSD) so light consumers like
 * CalculatorGrader can capture the "final" snapshot for the PDF report
 * without bundling the ML models. FaceGuard registers its video element here;
 * captureFaceSnapshot() draws the current frame, downscaled to JPEG.
 */

let videoEl: HTMLVideoElement | null = null;

export function registerFaceVideo(el: HTMLVideoElement | null): void {
  videoEl = el;
}

export function getFaceVideo(): HTMLVideoElement | null {
  return videoEl;
}

/** Capture the current webcam frame as a small JPEG data URL (~10–25 KB). */
export function captureFaceSnapshot(maxWidth = 320, quality = 0.6): string | null {
  try {
    const video = videoEl;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) return null;
    const scale = Math.min(1, maxWidth / video.videoWidth);
    const width = Math.max(1, Math.round(video.videoWidth * scale));
    const height = Math.max(1, Math.round(video.videoHeight * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL('image/jpeg', quality);
  } catch {
    return null;
  }
}