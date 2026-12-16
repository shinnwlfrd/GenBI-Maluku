const MAX_SOURCE_BYTES = 10 * 1024 * 1024;

export function isSupportedPhotoFile(file: File): boolean {
  return ['image/png', 'image/jpeg', 'image/webp'].includes(file.type)
    && file.size <= MAX_SOURCE_BYTES;
}

export function downscalePhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, 640 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas tidak tersedia');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const webp = canvas.toDataURL('image/webp', 0.82);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82));
      } catch (error) {
        reject(error instanceof Error ? error : new Error('Gambar tidak terbaca'));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gambar tidak terbaca'));
    };
    img.src = objectUrl;
  });
}
