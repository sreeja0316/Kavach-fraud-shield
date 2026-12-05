import type { UploadedImage } from '../types';

export function formatIndianTimestamp(date: Date): string {
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
    timeZoneName: 'short',
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Generates a realistic simulated "Digital Arrest" scam video call frame on an offscreen canvas
 * for Gemini Vision testing without relying on external URLs.
 */
export function createDemoVideoFrame(): UploadedImage | null {
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 540;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Simulated office/station backdrop
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 960, 540);

  // Subtle background flag/seal wall banner
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(60, 48, 840, 444);

  // Fake "CBI / MUMBAI CYBER POLICE" backdrop header
  ctx.fillStyle = '#7F1D1D';
  ctx.fillRect(60, 48, 840, 74);
  ctx.fillStyle = '#FDE68A';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MUMBAI CYBER CRIME / CBI SPECIAL CELL — CASE #IND/9042', 480, 93);

  // Stylized impersonator figure in khaki-like uniform silhouette
  ctx.fillStyle = '#785A28';
  ctx.beginPath();
  ctx.roundRect(350, 265, 260, 227, [36, 36, 0, 0]);
  ctx.fill();

  // Epaulettes / stars
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(365, 275, 48, 14);
  ctx.fillRect(547, 275, 48, 14);

  // Head silhouette
  ctx.fillStyle = '#D4A373';
  ctx.beginPath();
  ctx.arc(480, 208, 52, 0, Math.PI * 2);
  ctx.fill();

  // Fake official cap
  ctx.fillStyle = '#5C431C';
  ctx.beginPath();
  ctx.roundRect(425, 142, 110, 38, 10);
  ctx.fill();

  // Coercive on-screen call overlay banner
  ctx.fillStyle = 'rgba(127, 29, 29, 0.92)';
  ctx.fillRect(90, 412, 780, 62);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('DIGITAL ARREST IN PROGRESS — DO NOT HANG UP OR TELL FAMILY', 480, 444);
  ctx.fillStyle = '#FCA5A5';
  ctx.font = '15px monospace';
  ctx.fillText('STAY ON CAMERA · RBI ESCROW VERIFICATION DEPOSIT: INR 45,000', 480, 466);

  // Top-left live call badge
  ctx.fillStyle = '#090D16';
  ctx.fillRect(82, 138, 250, 40);
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(104, 158, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.font = '14px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('LIVE VIDEO · +91 98204-XXXX', 120, 163);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return null;

  const base64Data = dataUrl.slice(commaIdx + 1);
  const now = new Date();

  return {
    name: 'demo-digital-arrest-frame.jpg',
    mimeType: 'image/jpeg',
    data: base64Data,
    previewUrl: dataUrl,
    sizeBytes: Math.round((base64Data.length * 3) / 4),
    source: 'demo-frame',
    capturedAtDisplay: formatIndianTimestamp(now),
  };
}
