/**
 * Pide a Cloudinary la imagen ya optimizada para mostrarla:
 * - f_auto: el formato más ligero que acepte el navegador (WebP/AVIF en vez de PNG).
 * - q_auto: compresión automática sin pérdida visible.
 * - w_N:    ancho máximo en px (c_limit: nunca agranda una imagen chica).
 * Las URLs que no son de Cloudinary (blob: de la vista previa, otras) se regresan igual.
 * Para descargar el archivo original se sigue usando downloadUrl() con la URL sin transformar.
 */
export function optimizedImageUrl(url: string, width: number | null): string {
  if (!width || !url.includes('res.cloudinary.com') || !url.includes('/image/upload/')) return url;
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}
