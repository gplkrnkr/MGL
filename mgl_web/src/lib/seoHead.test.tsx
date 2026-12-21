import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { renderHook } from '@testing-library/react'
import { clearServerHead, usePageHead } from './seo'

const GENERIC = 'My Grand Labour connects local workers with job opportunities.'

// What the server sends for a job page (mgl_backend app/seo_pages.py render()).
function serverRenderedJobPage() {
  document.title = 'Welder in Peenya, Bengaluru · My Grand Labour'
  document.head.innerHTML = `
    <meta name="description" content="Welder in Peenya. ₹850 per day." data-default-content="${GENERIC}">
    <link rel="canonical" href="https://mygrandlabour.com/jobs/job-1" data-server-head>
    <meta name="robots" content="noindex" data-server-head>
    <meta property="og:title" content="Welder" data-server-head>
    <script type="application/ld+json" data-server-head>{"@type":"JobPosting"}</script>`
}

const head = (selector: string) => document.head.querySelectorAll(selector)
const description = () =>
  document.head.querySelector<HTMLMetaElement>('meta[name="description"]')!.content

beforeEach(serverRenderedJobPage)
afterEach(() => {
  document.head.innerHTML = ''
})

describe('server-rendered head tags', () => {
  it('clearServerHead removes them and puts back the site-wide description', () => {
    clearServerHead()
    expect(head('[data-server-head]')).toHaveLength(0)
    expect(description()).toBe(GENERIC)
    expect(head('[data-default-content]')).toHaveLength(0)
  })

  it("usePageHead replaces them rather than adding second copies", () => {
    const { unmount } = renderHook(() =>
      usePageHead({
        title: 'Welder in Peenya, Bengaluru · My Grand Labour',
        description: 'Welder in Peenya. ₹850 per day.',
        canonical: 'https://mygrandlabour.com/jobs/job-1',
        jsonLd: { '@type': 'JobPosting' },
      }),
    )
    expect(head('link[rel="canonical"]')).toHaveLength(1)
    expect(head('script[type="application/ld+json"]')).toHaveLength(1)
    expect(head('meta[name="robots"]')).toHaveLength(0)
    expect(head('meta[name="description"]')).toHaveLength(1)

    // Leaving the job page: nothing of the job is left, and the description is the generic one.
    unmount()
    expect(head('link[rel="canonical"], script[type="application/ld+json"]')).toHaveLength(0)
    expect(description()).toBe(GENERIC)
  })
})
