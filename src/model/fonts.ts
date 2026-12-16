/** The fonts a Text element can use. Each has a regular and a bold weight that its files include. */
export const FONTS = {
  maplestory: { label: 'Maplestory', family: 'Maplestory', regular: 300, bold: 700 },
  figtree: { label: 'Figtree', family: 'Figtree', regular: 400, bold: 800 },
  archivo: { label: 'Archivo', family: 'Archivo', regular: 400, bold: 800 },
  inter: { label: 'Inter', family: 'Inter', regular: 400, bold: 800 },
  poppins: { label: 'Poppins', family: 'Poppins', regular: 400, bold: 800 },
  'bebas-neue': { label: 'Bebas Neue', family: 'Bebas Neue', regular: 400, bold: 400 },
  'playfair-display': { label: 'Playfair Display', family: 'Playfair Display', regular: 400, bold: 800 },
} as const

export type FontId = keyof typeof FONTS

export const FONT_IDS = Object.keys(FONTS) as [FontId, ...FontId[]]
