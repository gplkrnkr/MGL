/**
 * GSTIN typo check, the same rules as mgl_backend app/gstin.py: 2 digits, then 13 letters or
 * digits, ending in the right check character. A pass means "well formed", not "registered":
 * never call a GSTIN verified on the strength of this.
 */
const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const SHAPE = /^[0-9]{2}[0-9A-Z]{13}$/

/** Uppercase with spaces removed. */
export const cleanGstin = (value: string) => value.replace(/\s+/g, '').toUpperCase()

export function gstinCheckCharacter(first14: string): string {
  let total = 0
  for (let i = 0; i < first14.length; i++) {
    const product = CHARS.indexOf(first14[i]) * (i % 2 ? 2 : 1)
    total += Math.floor(product / 36) + (product % 36)
  }
  return CHARS[(36 - (total % 36)) % 36]
}

/** A message for a malformed GSTIN, or null if it looks right. Expects a cleaned value. */
export function gstinProblem(gstin: string): string | null {
  if (gstin.length !== 15) {
    return 'A GSTIN has 15 characters. Check it against your GST registration certificate.'
  }
  if (!SHAPE.test(gstin)) {
    return "That doesn't look like a GSTIN: it starts with 2 digits, then letters and digits."
  }
  if (gstinCheckCharacter(gstin.slice(0, 14)) !== gstin[14]) {
    return "That GSTIN has a typo: its last character doesn't match. Check it against your certificate."
  }
  return null
}
