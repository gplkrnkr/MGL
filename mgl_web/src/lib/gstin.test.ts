import { describe, expect, it } from 'vitest'
import { cleanGstin, gstinCheckCharacter, gstinProblem } from './gstin'

// Same cases as mgl_backend tests/test_gstin.py.
describe('gstin', () => {
  it.each(['27AAPFU0939F1ZV', '29AAGCB7383J1Z4'])('accepts %s', (gstin) => {
    expect(gstinProblem(gstin)).toBeNull()
    expect(gstinCheckCharacter(gstin.slice(0, 14))).toBe(gstin[14])
  })

  it('catches a single wrong character', () => {
    expect(gstinProblem('27AAPFU0939F1ZX')).toMatch(/typo/)
    expect(gstinProblem('27AAPFU0938F1ZV')).toMatch(/typo/)
  })

  it('explains length and shape problems', () => {
    expect(gstinProblem('27AAPFU0939F1Z')).toMatch(/15 characters/)
    expect(gstinProblem('A7AAPFU0939F1ZV')).toMatch(/starts with 2 digits/)
  })

  it('cleans spaces and case', () => {
    expect(cleanGstin(' 27 aapfu 0939f1zv ')).toBe('27AAPFU0939F1ZV')
  })
})
