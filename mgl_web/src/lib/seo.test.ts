import { describe, expect, it } from 'vitest'
import { descriptionHtml, jobPageHead, jobPostingJsonLd } from './seo'
import { safeNext } from './next'
import type { Job } from '../api/types'

const job: Job = {
  id: 'j1',
  title: 'Mason for apartment project',
  description: 'Brick and block work for a residential tower.',
  location: 'Whitefield, Bengaluru',
  skillsRequired: ['Mason'],
  wageMin: 750,
  wageMax: 900,
  wagePeriod: 'daily',
  employerName: 'Sunrise Builders',
  distanceKm: 0,
  openings: 6,
  isUrgent: false,
  status: 'open',
  createdAt: '2026-11-21T08:30:00Z',
} as Job

describe('jobPostingJsonLd', () => {
  it("has Google's required JobPosting fields for a real open job", () => {
    const ld = jobPostingJsonLd(job) as Record<string, any>
    expect(ld['@type']).toBe('JobPosting')
    expect(ld.title).toBe(job.title)
    expect(ld.description).toBe('<p>Brick and block work for a residential tower.</p>')
    expect(ld.identifier).toEqual({ '@type': 'PropertyValue', name: 'Sunrise Builders', value: 'j1' })
    expect(ld.datePosted).toBe('2026-11-21')
    expect(ld.hiringOrganization).toEqual({ '@type': 'Organization', name: 'Sunrise Builders' })
    expect(ld.jobLocation.address.addressCountry).toBe('IN')
    expect(ld.jobLocation.address.addressLocality).toBe('Whitefield, Bengaluru')
    expect(ld.baseSalary).toEqual({
      '@type': 'MonetaryAmount',
      currency: 'INR',
      value: { '@type': 'QuantitativeValue', minValue: 750, maxValue: 900, unitText: 'DAY' },
    })
    expect(ld.url).toBe('https://mygrandlabour.com/jobs/j1')
    expect(ld).not.toHaveProperty('directApply')
  })

  it('uses MONTH for monthly wages', () => {
    const ld = jobPostingJsonLd({ ...job, wagePeriod: 'monthly' }) as Record<string, any>
    expect(ld.baseSalary.value.unitText).toBe('MONTH')
  })

  it('gives no markup to sample, closed or incomplete jobs', () => {
    expect(jobPostingJsonLd({ ...job, isSample: true })).toBeNull()
    expect(jobPostingJsonLd({ ...job, status: 'closed' })).toBeNull()
    expect(jobPostingJsonLd({ ...job, employerName: '  ' })).toBeNull()
    expect(jobPostingJsonLd({ ...job, description: '' })).toBeNull()
    expect(jobPostingJsonLd({ ...job, description: job.title })).toBeNull()
  })
})

describe('jobPageHead', () => {
  it('sets a canonical URL and keeps real open jobs indexable', () => {
    const head = jobPageHead(job)
    expect(head.canonical).toBe('https://mygrandlabour.com/jobs/j1')
    expect(head.title).toBe('Mason for apartment project in Whitefield, Bengaluru · My Grand Labour')
    expect(head.description).toMatch(/₹750–900 per day/)
    expect(head.robots).toBeUndefined()
    expect(head.jsonLd).not.toBeNull()
  })

  it('noindexes sample and closed jobs', () => {
    expect(jobPageHead({ ...job, isSample: true }).robots).toBe('noindex')
    expect(jobPageHead({ ...job, status: 'closed' }).robots).toBe('noindex')
  })
})

// The same job as mgl_backend tests/test_seo_pages.py: the server's tags must match these.
describe('matches the server-rendered tags', () => {
  const welder = {
    ...job,
    id: 'job-1',
    title: 'Welder for steel fabrication',
    description: 'Arc welding on site.\nOwn tools a plus.\n\nShift 8am-5pm.',
    location: 'Peenya, Bengaluru',
    wageMin: 850,
    wageMax: 1100,
    employerName: 'Shree Steel',
    createdAt: '2026-12-01T00:00:00Z',
  } as Job

  it('builds the same JobPosting', () => {
    const ld = jobPostingJsonLd(welder) as Record<string, any>
    expect(ld.description).toBe('<p>Arc welding on site.<br>Own tools a plus.</p><p>Shift 8am-5pm.</p>')
    expect(ld.identifier).toEqual({ '@type': 'PropertyValue', name: 'Shree Steel', value: 'job-1' })
    expect(ld.datePosted).toBe('2026-12-01')
    expect(ld.baseSalary.value).toEqual({
      '@type': 'QuantitativeValue',
      minValue: 850,
      maxValue: 1100,
      unitText: 'DAY',
    })
  })

  it('builds the same title and description, with Indian digit grouping', () => {
    const head = jobPageHead({ ...welder, wageMin: 100000, wageMax: 125000, wagePeriod: 'monthly' })
    expect(head.title).toBe('Welder for steel fabrication in Peenya, Bengaluru · My Grand Labour')
    expect(head.description).toBe(
      'Welder for steel fabrication in Peenya, Bengaluru. ₹1,00,000–1,25,000 per month. ' +
        'View the job and apply on My Grand Labour.',
    )
  })

  it('escapes the description the same way', () => {
    expect(descriptionHtml('a < b & c\n\n<script>')).toBe('<p>a &lt; b &amp; c</p><p>&lt;script&gt;</p>')
  })
})

describe('safeNext', () => {
  it('only accepts same-site paths', () => {
    expect(safeNext('/jobs/j1')).toBe('/jobs/j1')
    expect(safeNext(null)).toBeNull()
    expect(safeNext('https://evil.example')).toBeNull()
    expect(safeNext('//evil.example')).toBeNull()
    expect(safeNext('/\\evil.example')).toBeNull()
  })
})
