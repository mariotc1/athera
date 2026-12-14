/**
 * Recorta una imagen al cuadrado central y la reduce a `size` px en JPEG, para guardarla en
 * IndexedDB sin ocupar casi nada (una foto de perfil de 256 px pesa unos 20 KB).
 */
export async function squareThumbnail(file: File, size = 256, quality = 0.85): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas no disponible');
  ctx.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', quality);
}
