import type { Ctx } from '../slides/types'

export function roundedRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2))
}

/**
 * Draws the image to fill the box, cropping the overflow (like CSS object-fit: cover).
 * `zoom` above 1 scales it up around the centre, for a slow zoom-in.
 */
export function drawCover(ctx: Ctx, img: ImageBitmap, x: number, y: number, w: number, h: number, zoom = 1): void {
  const scale = Math.max(w / img.width, h / img.height) * zoom
  const dw = img.width * scale
  const dh = img.height * scale
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
  ctx.restore()
}

/** An image in a rounded box, or a placeholder box when the image is missing. */
export function drawImageBox(
  ctx: Ctx,
  img: ImageBitmap | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  placeholder: string,
): void {
  ctx.save()
  roundedRect(ctx, x, y, w, h, radius)
  ctx.clip()
  if (img) drawCover(ctx, img, x, y, w, h)
  else {
    ctx.fillStyle = placeholder
    ctx.fillRect(x, y, w, h)
  }
  ctx.restore()
}
