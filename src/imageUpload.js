// Subida de imágenes a Firebase Storage.
// Cada foto se redimensiona en el navegador antes de subirla:
//   - foto grande: máx. 1600 px, WebP  (para la galería del producto)
//   - miniatura:   máx. 480 px,  WebP  (para el catálogo: ~20-40 KB)
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { storage } from './firebase';

export const FULL_MAX = 1600;
export const THUMB_MAX = 480;

export const isDataUrl = (s) => typeof s === 'string' && s.startsWith('data:');
export const isStorageUrl = (s) => typeof s === 'string' && s.includes('firebasestorage.googleapis.com');

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('No se pudo leer la imagen'));
    img.src = src;
  });
}

const fileToDataUrl = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = reject;
  r.readAsDataURL(file);
});

/** Redimensiona (File | dataURL) a un Blob WebP (JPEG si el navegador no soporta WebP). */
export async function resizeToBlob(source, maxSide, quality = 0.85) {
  const src = source instanceof Blob ? await fileToDataUrl(source) : source;
  const img = await loadImage(src);
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.round(img.width * scale);
  const h = Math.round(img.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const toBlob = (type) => new Promise((res) => canvas.toBlob(res, type, quality));
  let blob = await toBlob('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await toBlob('image/jpeg');
  if (!blob) throw new Error('No se pudo procesar la imagen');
  return blob;
}

/** Versión liviana para la vista previa en el admin (antes de subir). */
export async function fileToPreviewDataUrl(file) {
  const blob = await resizeToBlob(file, FULL_MAX, 0.85);
  return fileToDataUrl(blob);
}

async function uploadBlob(path, blob) {
  const r = ref(storage, path);
  await uploadBytes(r, blob, {
    contentType: blob.type,
    cacheControl: 'public, max-age=31536000, immutable',
  });
  return getDownloadURL(r);
}

const ext = (blob) => (blob.type === 'image/webp' ? 'webp' : 'jpg');

/** Traduce errores de Storage a algo que el admin entienda. */
export function storageErrorMessage(err) {
  const code = err?.code || '';
  if (code === 'storage/unauthorized') {
    return 'Storage rechazó la subida: inicia sesión con un correo administrador (ADMIN_EMAILS) y despliega storage.rules.';
  }
  if (code === 'storage/unknown' || code === 'storage/bucket-not-found' || code === 'storage/project-not-found') {
    return 'Firebase Storage no está activo en el proyecto. Actívalo en la consola de Firebase (plan Blaze).';
  }
  if (code === 'storage/retry-limit-exceeded') return 'Sin conexión estable: no se pudo subir la imagen.';
  return err?.message || 'Error subiendo imagen';
}

/**
 * Sube las fotos de un producto. Las que ya son URLs se dejan igual.
 * @returns {Promise<{ image: string[], thumb: string|null }>}
 */
export async function uploadProductImages(productId, sources, { currentThumb = null, onProgress } = {}) {
  const stamp = Date.now();
  const total = sources.length;
  const urls = [];
  let thumb = currentThumb;

  for (let i = 0; i < total; i++) {
    const src = sources[i];
    onProgress?.(i, total);
    if (!isDataUrl(src) && !(src instanceof Blob)) {
      urls.push(src); // ya está en Storage (u otra URL)
      continue;
    }
    const full = await resizeToBlob(src, FULL_MAX, 0.85);
    urls.push(await uploadBlob(`productos/${productId}/${stamp}-${i}.${ext(full)}`, full));

    // La miniatura sale de la primera foto (la portada del catálogo)
    if (i === 0) {
      const small = await resizeToBlob(src, THUMB_MAX, 0.75);
      thumb = await uploadBlob(`productos/${productId}/thumb-${stamp}.${ext(small)}`, small);
    }
  }
  onProgress?.(total, total);
  return { image: urls, thumb };
}

/** Sube la imagen del hero (portada de la página). */
export async function uploadHeroImage(source) {
  const blob = await resizeToBlob(source, 1800, 0.85);
  return uploadBlob(`config/hero-${Date.now()}.${ext(blob)}`, blob);
}

/** Sube otras imágenes de la página (por ejemplo la de "Sobre nosotros"). */
export async function uploadConfigImage(source, name = 'imagen') {
  const blob = await resizeToBlob(source, 1600, 0.82);
  return uploadBlob(`config/${name}-${Date.now()}.${ext(blob)}`, blob);
}

/** Borra archivos de Storage que ya no se usan (no falla si no existen). */
export async function deleteStorageUrls(urls = []) {
  await Promise.all(
    urls.filter(isStorageUrl).map((u) => deleteObject(ref(storage, u)).catch(() => {}))
  );
}
