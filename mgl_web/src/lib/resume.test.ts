import { describe, expect, it } from 'vitest'
import { fileHref, resumeFileProblem } from './resume'

const file = (name: string, size = 1000) => new File([new Uint8Array(size)], name)

describe('resumeFileProblem', () => {
  it('accepts PDF and .docx', () => {
    expect(resumeFileProblem(file('Ravi CV.pdf'))).toBeNull()
    expect(resumeFileProblem(file('resume.DOCX'))).toBeNull()
  })

  it('asks for .docx or PDF instead of old .doc files', () => {
    expect(resumeFileProblem(file('cv.doc'))).toMatch(/save it as \.docx or PDF/)
  })

  it('refuses other formats', () => {
    for (const name of ['cv.exe', 'cv.html', 'cv.jpg', 'cv.docm', 'cv.pdf.exe', 'cv']) {
      expect(resumeFileProblem(file(name))).toMatch(/Only PDF and Word/)
    }
  })

  it('refuses files over 5 MB and empty files', () => {
    expect(resumeFileProblem(file('cv.pdf', 5 * 1024 * 1024 + 1))).toMatch(/up to 5 MB/)
    expect(resumeFileProblem(file('cv.pdf', 0))).toMatch(/empty/)
  })
})

describe('fileHref', () => {
  it('keeps absolute (S3) links and prefixes relative ones with the API origin', () => {
    expect(fileHref('https://bucket.example/r.pdf?sig=1')).toBe('https://bucket.example/r.pdf?sig=1')
    expect(fileHref('/files/resumes/a.pdf?sig=1')).toMatch(/\/files\/resumes\/a\.pdf\?sig=1$/)
  })
})
