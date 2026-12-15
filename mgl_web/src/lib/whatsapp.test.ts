import { describe, expect, it } from 'vitest'
import { rebookMessage, whatsappLink } from './whatsapp'

describe('whatsapp', () => {
  it('builds a wa.me link with digits only and an encoded message', () => {
    const href = whatsappLink('+91 98000 00001', 'Hi & bye')
    expect(href).toBe('https://wa.me/919800000001?text=Hi%20%26%20bye')
  })

  it('writes a rebook message with the job link', () => {
    const text = rebookMessage('Ravi Kumar', { id: 'j1', title: 'Mason', location: 'Chennai' }, 'Acme Builders')
    expect(text).toContain('Hello Ravi,')
    expect(text).toContain('from Acme Builders')
    expect(text).toContain('Mason in Chennai')
    expect(text).toContain('https://mygrandlabour.com/jobs/j1')
  })
})
