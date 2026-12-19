/** Sample dominant colours from a data URL (browser only). */
export async function extractPaletteFromDataUrl(
  dataUrl: string,
  maxColors = 4
): Promise<string[]> {
  if (typeof document === 'undefined') return [];
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 48;
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve([]);
        return;
      }
      ctx.drawImage(img, 0, 0, size, size);
      const data = ctx.getImageData(0, 0, size, size).data;
      const buckets = new Map<string, number>();
      for (let i = 0; i < data.length; i += 16) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 128) continue;
        const key = `#${[r, g, b].map((c) => Math.round(c / 32) * 32).map((c) => c.toString(16).padStart(2, '0')).join('')}`;
        buckets.set(key, (buckets.get(key) || 0) + 1);
      }
      const sorted = [...buckets.entries()].sort((a, b) => b[1] - a[1]).map(([hex]) => hex);
      resolve(sorted.slice(0, maxColors));
    };
    img.onerror = () => resolve([]);
    img.src = dataUrl;
  });
}