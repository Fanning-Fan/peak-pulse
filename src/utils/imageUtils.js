/**
 * Compresses a File/Blob image in the browser using an offscreen <canvas>.
 * Returns both a ~850px image for accurate AI food scanning and a compact ~180px
 * thumbnail (~8-14 KB) for the synced visual food diary.
 */
export async function processMealPhoto(file) {
  const bitmapUrl = await readFileAsDataUrl(file);
  const img = await loadImage(bitmapUrl);

  const aiDataUrl = resizeImageToJpeg(img, 880, 0.78);
  const thumbnailDataUrl = resizeImageToJpeg(img, 180, 0.6);

  return { aiDataUrl, thumbnailDataUrl };
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode image."));
    img.src = src;
  });
}

function resizeImageToJpeg(img, maxDim, quality) {
  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    if (width >= height) {
      height = Math.round((height * maxDim) / width);
      width = maxDim;
    } else {
      width = Math.round((width * maxDim) / height);
      height = maxDim;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#0b1120";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}
