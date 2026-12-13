// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://mygrandlabour.com/jobs/job-1"}
import { beforeEach, describe, expect, it } from 'vitest'
import raw from '../../public/chat-widget.js?raw'

type Chat = { route(path: string): void; whatsappUrl(lang: string, a: object, path?: string): string }
const w = window as unknown as { mglChat?: Chat }
const load = () => new Function(raw)()
const chatButton = () => document.getElementById('mgl-chat-button') as HTMLButtonElement | null
const panel = () => document.getElementById('mgl-chat') as HTMLElement
const pick = (text: string) =>
  [...panel().querySelectorAll('button')].find((b) => b.textContent === text)!.click()
const answer = (text: string) => {
  const input = panel().querySelector('input')!
  input.value = text
  panel().querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }))
}
const message = () => {
  const href = panel().querySelector<HTMLAnchorElement>('a.mc-wa')!.href
  expect(href.startsWith('https://wa.me/917619430077?text=')).toBe(true)
  return decodeURIComponent(href.split('?text=')[1])
}

beforeEach(() => {
  localStorage.clear()
  document.head.innerHTML = ''
  document.body.innerHTML = ''
  delete w.mglChat
  load()
})

describe('WhatsApp chat', () => {
  it('shows only on the home page and the public job pages', () => {
    for (const path of ['/', '/jobs', '/jobs/', '/jobs/abc', '/home.html']) {
      w.mglChat!.route(path)
      expect(chatButton()!.hidden, path).toBe(false)
    }
    for (const path of ['/login', '/profile', '/employer', '/jobs/abc/apply', '/worker/readiness']) {
      w.mglChat!.route(path)
      expect(chatButton()!.hidden, path).toBe(true)
    }
  })

  it('is not added at all on other pages', () => {
    document.body.innerHTML = ''
    delete w.mglChat
    window.history.replaceState(null, '', '/login')
    load()
    expect(chatButton()).toBeNull()
    window.history.replaceState(null, '', '/jobs/job-1')
  })

  it('asks a worker four questions and fills in the WhatsApp message, with the job link', () => {
    chatButton()!.click()
    expect(panel().hidden).toBe(false)
    pick('I’m looking for work')
    answer('Ravi Kumar')
    pick('Welder')
    answer('Peenya, Bengaluru')
    expect(message()).toBe(
      'Hello MGL! My name is Ravi Kumar. I’m looking for work as a Welder in Peenya, Bengaluru.\n' +
        'About this job: https://mygrandlabour.com/jobs/job-1\n\n' +
        '(Sent from the chat on mygrandlabour.com)',
    )
  })

  it('lets a worker type a trade that is not listed', () => {
    chatButton()!.click()
    pick('I’m looking for work')
    answer('Asha')
    pick('Other')
    answer('Tile fitter')
    answer('Pune')
    expect(message()).toMatch(/^Hello MGL! My name is Asha\. I’m looking for work as a Tile fitter in Pune\./)
  })

  it('asks an employer what they need, without the job link', () => {
    chatButton()!.click()
    pick('I’m hiring workers')
    answer('Sunrise Builders')
    answer('5 masons, 2 helpers')
    answer('Whitefield')
    expect(message()).toBe(
      'Hello MGL! My name is Sunrise Builders. I’m hiring workers in Whitefield: 5 masons, 2 helpers.\n\n' +
        '(Sent from the chat on mygrandlabour.com)',
    )
  })

  it('works in Hindi, remembers the choice, and asks again on an empty answer', () => {
    chatButton()!.click()
    pick('हिन्दी')
    expect(localStorage.getItem('mgl-chat-lang')).toBe('hi')
    expect(panel().getAttribute('lang')).toBe('hi')
    pick('मुझे काम चाहिए')
    answer('   ')
    expect(panel().querySelector('.mc-error')!.textContent).toBe('कृपया जवाब लिखें।')
    answer('रवि')
    pick('राजमिस्त्री')
    answer('पुणे')
    expect(message()).toMatch(/^नमस्ते MGL! मेरा नाम रवि है। मुझे पुणे में राजमिस्त्री का काम चाहिए।/)
  })

  it('closes with Escape and returns focus to the button', () => {
    chatButton()!.click()
    panel().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(panel().hidden).toBe(true)
    expect(document.activeElement).toBe(chatButton())
    expect(chatButton()!.getAttribute('aria-expanded')).toBe('false')
  })

  it('treats answers as text, never HTML', () => {
    chatButton()!.click()
    pick('Something else')
    answer('<img src=x onerror=alert(1)>')
    expect(panel().querySelector('img')).toBeNull()
    expect(panel().textContent).toContain('<img src=x onerror=alert(1)>')
  })
})
